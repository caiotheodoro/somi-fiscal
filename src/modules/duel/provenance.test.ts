import { describe, expect, it } from "vitest";
import replayJson from "../../../public/data/duel-replay.json";
import type { DuelExample, DuelReplay } from "../../lib/types";
import { evaluateSide, strictCount, tallyReplay, toleranceCount, truthTaxBrl } from "./duelMath";
import {
  EXAMPLE_BASE_KEYS,
  PREMISE_RULE_ID,
  REPLAY_BASE_KEYS,
  SIDE_BASE_KEYS,
  SIDE_SHOWN_KEYS,
  asBag,
  deriveNotes,
  extraFields,
  fullyShownArmContainers,
  isLongText,
  readAnnotations,
  readArmRun,
  readCommitBounds,
  readExampleCuration,
  readReplayCuration,
  readRunDateStatus,
  recordedFlagsAgree,
  readFinishReason,
  readReplayRunDate,
  readSideRunDate,
  readTolerance,
} from "./provenance";

const replay = replayJson as unknown as DuelReplay;
const withFields = (extra: Record<string, unknown>) =>
  ({ ...replay, ...extra }) as DuelReplay & Record<string, unknown>;

describe("tolerance", () => {
  it("is never defaulted: absent, malformed or non-positive reads as null", () => {
    for (const r of [
      { ...replay, accuracy_tolerance_brl: undefined, tolerance_brl: undefined, scoring: undefined },
      withFields({ accuracy_tolerance_brl: "abc" }),
      withFields({ accuracy_tolerance_brl: "0.00" }),
      withFields({ accuracy_tolerance_brl: "-0.05" }),
      withFields({ accuracy_tolerance_brl: "0.005" }),
    ]) {
      expect(readTolerance(r as DuelReplay)).toBeNull();
    }
  });
  it("reads a declared tolerance from the top level or a scoring block, with its field path", () => {
    expect(readTolerance(withFields({ accuracy_tolerance_brl: "0.05" }))).toEqual({
      centavos: 5,
      field: "accuracy_tolerance_brl",
    });
    expect(readTolerance(withFields({ accuracy_tolerance_brl: undefined, scoring: { tolerance_brl: "0.10" } }))).toEqual({
      centavos: 10,
      field: "scoring.tolerance_brl",
    });
  });
  it("keeps the strict verdict apart from the tolerance verdict", () => {
    const side = {
      parsed_ok: true,
      abstained: false,
      predicted_fields: {},
      cited_rule_ids: [],
      confidence: null,
      raw_text: "",
      prompt_sha256: "x",
    };
    const near = { ...side, predicted_tax_brl: "10.01", error_brl: "0.01" };
    expect(evaluateSide(near, "10.00").verdict).toBe("off");
    expect(evaluateSide(near, "10.00", 5).verdict).toBe("within_tolerance");
    expect(evaluateSide({ ...side, predicted_tax_brl: "9.95", error_brl: "-0.05" }, "10.00", 5).verdict).toBe(
      "within_tolerance",
    );
    expect(evaluateSide({ ...side, predicted_tax_brl: "10.06", error_brl: "0.06" }, "10.00", 5).verdict).toBe("off");
    expect(evaluateSide({ ...side, predicted_tax_brl: "10.00", error_brl: "0.00" }, "10.00", 5).verdict).toBe("exact");
  });
  it("never lets a tolerance change the strict count on the committed artifact", () => {
    const strict = tallyReplay(replay);
    const loose = tallyReplay(replay, 5);
    for (const arm of ["closed_book", "oracle_statute"] as const) {
      expect(strictCount(loose[arm])).toBe(strictCount(strict[arm]));
      expect(toleranceCount(loose[arm])).toBeGreaterThanOrEqual(strictCount(strict[arm]));
      expect(strict[arm].within_tolerance).toBe(0);
    }
  });
});

describe("run provenance", () => {
  it("reports no date unless the artifact carries one", () => {
    const bare = { ...replay } as Record<string, unknown>;
    for (const k of Object.keys(bare)) if (!REPLAY_BASE_KEYS.includes(k)) delete bare[k];
    expect(readReplayRunDate(bare as unknown as DuelReplay)).toBeNull();
  });
  it("prefers the side's own date, then the arm run record, then the replay", () => {
    const ex = replay.examples[0];
    const r = withFields({
      source_runs: undefined,
      run_date_utc: "replay-level",
      runs: { arm0_parametric: { recorded_at_utc: "arm-level", source: "a.jsonl" } },
    });
    expect(readSideRunDate(r, "closed_book", ex.closed_book)).toEqual({
      field: "runs.arm0_parametric.recorded_at_utc",
      value: "arm-level",
    });
    expect(readSideRunDate(r, "oracle_statute", ex.oracle_statute)?.value).toBe("replay-level");
    const own = { ...ex.closed_book, recorded_at_utc: "side-level" };
    expect(readSideRunDate(r, "closed_book", own)?.value).toBe("side-level");
    expect(readArmRun(r, "closed_book")?.field).toBe("runs.arm0_parametric");
    expect(fullyShownArmContainers(r)).toEqual(["runs"]);
    expect(
      fullyShownArmContainers(withFields({ source_runs: undefined, runs: { arm0_parametric: { a: 1 }, other: 1 } })),
    ).toEqual([]);
    const listed = withFields({ source_runs: [{ arm: "arm1b_oracle_statute", raw_git_last_commit_at: "d2", run_date: null }] });
    expect(readArmRun(listed, "oracle_statute")?.field).toBe("source_runs[0]");
    expect(readArmRun(listed, "closed_book")).toBeNull();
    expect(readCommitBounds(readArmRun(listed, "oracle_statute"))).toEqual({ first: null, last: "d2", field: "source_runs[0]" });
    expect(fullyShownArmContainers(listed)).toEqual(["source_runs"]);
    // a status object or a null run_date is never read as a date
    const undated = withFields({ source_runs: listed.source_runs, run_dates: { status: "not_recorded_upstream", note: "n" } } as never);
    expect(readReplayRunDate(undated)).toBeNull();
    expect(readSideRunDate(undated, "oracle_statute", ex.oracle_statute)).toBeNull();
    expect(readRunDateStatus(undated)).toEqual({ status: "not_recorded_upstream", note: "n", field: "run_dates" });
  });
  it("reads a finish reason and leaves unknown side fields as extras", () => {
    const side = { ...replay.examples[0].closed_book, finish_reason: "length", prompt_text: "p", usage: { total: 1 } };
    const finish = readFinishReason(side);
    expect(finish).toEqual({ field: "finish_reason", value: "length" });
    const extras = extraFields(asBag(side), SIDE_BASE_KEYS, [...SIDE_SHOWN_KEYS, finish!.field]).map(([k]) => k);
    expect(extras).toContain("prompt_text");
    expect(extras).toContain("usage");
    for (const k of [...SIDE_BASE_KEYS, ...SIDE_SHOWN_KEYS]) expect(extras).not.toContain(k);
  });
  it("does not hide a nested object because one of its members was read", () => {
    const r = withFields({ scoring: { tolerance_brl: "0.05", metric: "centavo" } });
    expect(extraFields(asBag(r), REPLAY_BASE_KEYS, ["scoring.tolerance_brl"]).map(([k]) => k)).toContain("scoring");
  });
  it("treats long, multi-line and large structured values as blocks", () => {
    expect(isLongText("curto")).toBe(false);
    expect(isLongText("a\nb")).toBe(true);
    expect(isLongText("x".repeat(141))).toBe(true);
    expect(isLongText({ a: 1 })).toBe(false);
    expect(isLongText(5)).toBe(false);
  });
});

describe("annotations", () => {
  it("reads strings, lists, objects and flag maps verbatim, with their artifact path", () => {
    const { annotations, consumed } = readAnnotations({
      task_id: "t",
      annotations: [
        "nota simples",
        { kind: "legal_contestability", label: "Premissa", text: "Crédito depende de premissa.", citation: "LC 214/2025 art. 47" },
        { code: "low_information", severity: "info" },
      ],
      caveats: { legal_contestability: "Leitura contestável.", low_information: true, ignored: false },
      tags: ["a", "b"],
    });
    expect(consumed).toEqual(["annotations", "caveats", "tags"]);
    expect(annotations.map((a) => [a.field, a.kind, a.text, a.legal])).toEqual([
      ["annotations[0]", null, "nota simples", false],
      ["annotations[1]", "legal_contestability", "Crédito depende de premissa.", true],
      ["annotations[2]", "low_information", "", false],
      ["caveats.legal_contestability", "legal_contestability", "Leitura contestável.", true],
      ["caveats.low_information", "low_information", "", false],
      ["tags[0]", null, "a", false],
      ["tags[1]", null, "b", false],
    ]);
    expect(annotations[1]).toMatchObject({ label: "Premissa", citation: "LC 214/2025 art. 47" });
    expect(annotations[2].severity).toBe("info");
  });
  it("returns nothing for an object without annotation fields, and base keys never leak as extras", () => {
    for (const ex of replay.examples) {
      const { annotations, consumed } = readAnnotations(ex);
      const extras = extraFields(asBag(ex), EXAMPLE_BASE_KEYS, consumed).map(([k]) => k);
      for (const k of extras) expect(EXAMPLE_BASE_KEYS).not.toContain(k);
      for (const a of annotations) expect(consumed.some((c) => a.field.startsWith(c))).toBe(true);
    }
    expect(readAnnotations({ task_id: "t" })).toEqual({ annotations: [], consumed: [] });
    expect(readAnnotations(null)).toEqual({ annotations: [], consumed: [] });
  });
});

describe("derived observations", () => {
  it("come only from base fields: a zero engine reference and the premise rule in the proof", () => {
    for (const ex of replay.examples) {
      const notes = deriveNotes(ex);
      expect(notes.includes("zero_truth")).toBe(Number(truthTaxBrl(ex)) === 0);
      expect(notes.includes("premise_rule")).toBe(ex.proof_dag.some((s) => s.rule_id === PREMISE_RULE_ID));
    }
    const plain = { ground_truth: { primary_tax_brl: "1.00" }, proof_dag: [] } as unknown as DuelExample;
    expect(deriveNotes(plain)).toEqual([]);
  });
});

describe("committed artifact, schema 1.1.0 fields", () => {
  it("declares a tolerance and never a run date", () => {
    expect(readTolerance(replay)).toEqual({ centavos: 5, field: "accuracy_tolerance_brl" });
    expect(readReplayRunDate(replay)).toBeNull();
    expect(readRunDateStatus(replay)?.status).toBe("not_recorded_upstream");
    for (const ex of replay.examples) {
      for (const arm of ["closed_book", "oracle_statute"] as const) {
        expect(readSideRunDate(replay, arm, ex[arm])).toBeNull();
      }
    }
    for (const arm of ["closed_book", "oracle_statute"] as const) {
      const bounds = readCommitBounds(readArmRun(replay, arm));
      expect(bounds?.first).toMatch(/^\d{4}-\d{2}-\d{2}T/);
      expect(bounds?.last).toMatch(/^\d{4}-\d{2}-\d{2}T/);
    }
  });
  it("recorded per-side flags and the exporter tally agree with what the screen recomputes", () => {
    const tol = readTolerance(replay)!.centavos;
    const tally = tallyReplay(replay, tol);
    const recorded = readReplayCuration(replay)!.displayed!;
    expect(recorded.n).toBe(tally.n);
    for (const arm of ["closed_book", "oracle_statute"] as const) {
      expect(recorded[arm].centavo_exact).toBe(strictCount(tally[arm]));
      expect(recorded[arm].within_tolerance_not_exact).toBe(tally[arm].within_tolerance);
      expect(recorded[arm].wrong).toBe(tally[arm].off);
      expect(recorded[arm].unparseable).toBe(tally[arm].unparseable);
      for (const ex of replay.examples) {
        const verdict = evaluateSide(ex[arm], truthTaxBrl(ex), tol).verdict;
        expect(recordedFlagsAgree(ex[arm], verdict, true), `${ex.task_id}/${arm}`).toBe(true);
      }
    }
    const byTier = readReplayCuration(replay)!.byTier;
    expect(byTier.reduce((a, t) => a + t.tally.n, 0)).toBe(tally.n);
  });
  it("reads every example's curation, and every tier and flag has a definition in the artifact", () => {
    const rc = readReplayCuration(replay)!;
    expect(rc.selectionRule).toBeTruthy();
    for (const ex of replay.examples) {
      const c = readExampleCuration(ex)!;
      expect(c.tier, ex.task_id).toBeTruthy();
      expect(rc.tierDefinitions[c.tier!], c.tier!).toBeTruthy();
      for (const f of c.flags) expect(rc.flagDefinitions[f], f).toBeTruthy();
      expect(c.contestable).toBe(c.tier === "contestable_premise");
      if (c.contestable) expect(c.notes.length, ex.task_id).toBeGreaterThan(0);
      expect(c.reviewed).toBe(false);
    }
    expect(readExampleCuration({ task_id: "t" })).toBeNull();
  });
});
