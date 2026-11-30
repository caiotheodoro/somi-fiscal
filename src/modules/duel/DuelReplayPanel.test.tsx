import { describe, expect, it } from "vitest";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import replayJson from "../../../public/data/duel-replay.json";
import type { DuelReplay } from "../../lib/types";
import { DuelReplayPanel } from "./DuelReplayPanel";
import * as C from "./copy";
import { DERIVED_NOTE, L, VERDICT_LABEL } from "./copy";
import { formatBrl, formatCentavos, strictCount, tallyReplay, truthTaxBrl } from "./duelMath";
import {
  EXAMPLE_BASE_KEYS,
  PREMISE_RULE_ID,
  REPLAY_BASE_KEYS,
  SIDE_BASE_KEYS,
  readExampleCuration,
  readReplayCuration,
  readTolerance,
} from "./provenance";

const replay = replayJson as unknown as DuelReplay;
const render = (props: Parameters<typeof DuelReplayPanel>[0]) =>
  renderToStaticMarkup(createElement(DuelReplayPanel, props));
const esc = (s: string) =>
  s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;").replace(/'/g, "&#x27;");

const pickKeys = <T extends object>(o: T, keys: readonly string[]): T =>
  Object.fromEntries(Object.entries(o).filter(([k]) => keys.includes(k))) as T;

/** The committed artifact reduced to the base schema, so optional-field behaviour is tested from a known floor. */
const base: DuelReplay = {
  ...pickKeys(replay, REPLAY_BASE_KEYS),
  examples: replay.examples.map((e) => ({
    ...pickKeys(e, EXAMPLE_BASE_KEYS),
    closed_book: pickKeys(e.closed_book, SIDE_BASE_KEYS),
    oracle_statute: pickKeys(e.oracle_statute, SIDE_BASE_KEYS),
  })),
};

describe("DuelReplayPanel (server render, committed artifact)", () => {
  it("shows the caveats, engine truth, both predictions, errors and prompt hashes", () => {
    const ex = replay.examples[0];
    const html = render({ replay });
    expect(html).toContain(C.DUEL_CAVEAT);
    expect(html).toContain(esc(C.DUEL_REFERENCE_NOTE));
    expect(html).not.toContain(C.DUEL_UNEXPECTED_STATUS);
    expect(html).toContain(esc(replay.model_id));
    expect(html).toContain(formatBrl(truthTaxBrl(ex)));
    for (const arm of ["closed_book", "oracle_statute"] as const) {
      expect(html).toContain(ex[arm].prompt_sha256);
      if (ex[arm].predicted_tax_brl) expect(html).toContain(formatBrl(ex[arm].predicted_tax_brl));
      if (ex[arm].error_brl && ex[arm].error_brl !== "0.00") {
        expect(html).toContain(formatBrl(ex[arm].error_brl, { signed: true }));
      }
    }
    expect(html).toContain(L.rawOutput);
    for (const e of replay.examples) expect(html).toContain(e.task_id);
  });

  it("puts the strict centavo count first and labels the tolerance with the artifact's own value", () => {
    const html = render({ replay });
    const tol = readTolerance(replay)!;
    const tally = tallyReplay(replay, tol.centavos);
    const label = C.METRIC_TOLERANCE(formatCentavos(tol.centavos));
    expect(html.indexOf(`<th scope="col">${C.METRIC_STRICT}</th>`)).toBeGreaterThan(0);
    expect(html.indexOf(`<th scope="col">${C.METRIC_STRICT}</th>`)).toBeLessThan(html.indexOf(label));
    expect(html).toContain(esc(C.METRIC_TOLERANCE_HINT(formatCentavos(tol.centavos), tol.field)));
    for (const arm of ["closed_book", "oracle_statute"] as const) {
      expect(html).toContain(`data-testid="duel-tally-${arm}-strict"><strong>${strictCount(tally[arm])}</strong>`);
      expect(html).toContain(`data-testid="duel-tally-${arm}-tolerance">${tally[arm].within_tolerance}<`);
    }
    expect(html).not.toContain("duel-tally-mismatch");
    // recorded pool and per-tier tallies are shown as recorded
    const rc = readReplayCuration(replay)!;
    expect(html).toContain(`data-testid="duel-tally-pool-closed_book-strict"><strong>${rc.pool!.closed_book.centavo_exact}</strong>`);
    for (const { tier } of rc.byTier) expect(html).toContain(`data-scope="tier-${tier}"`);
  });

  it("shows run-date status, commit bounds, prompt reproduction and finish reason from the artifact", () => {
    const html = render({ replay });
    expect(html).toContain(C.RUN_DATE_NOT_RECORDED);
    expect(html).toContain("not_recorded_upstream");
    expect(html).not.toContain(C.RUN_DATE_ABSENT_NOTE);
    expect(html).toContain(esc(C.COMMIT_BOUNDS_NOTE));
    expect(html).toContain('href="data/prompt-materials.json"');
    expect(html).toContain(esc(C.PROMPT_REPRO_LIMIT));
    expect(html).toContain("duel-closed_book-finish");
    const cut = replay.examples.find((e) => (e.closed_book as unknown as { finish_reason?: string }).finish_reason === "length");
    if (cut) expect(render({ replay, initialTaskId: cut.task_id })).toContain(esc(C.FINISH_LENGTH_NOTE));
  });

  it("annotates a contestable example with the artifact's notes and never calls it settled law", () => {
    const rc = readReplayCuration(replay)!;
    expect(render({ replay })).toContain(esc(rc.selectionRule!));
    for (const ex of replay.examples) {
      const c = readExampleCuration(ex)!;
      const html = render({ replay, initialTaskId: ex.task_id });
      expect(html).toContain(`data-tier="${c.tier}"`);
      for (const note of c.notes) expect(html).toContain(esc(note));
      for (const flag of c.flags) expect(html).toContain(`<code>${flag}</code>`);
      expect(html.includes(esc(C.LEGAL_SOURCE_NOTE)), ex.task_id).toBe(c.contestable);
      expect(html).toContain("reviewed_by_tax_professional");
      // the artifact's curation replaces screen-derived observations
      expect(html).not.toContain("duel-derived-notes");
    }
  });

  it("renders an unparseable side without inventing an amount", () => {
    const ex = replay.examples.find((e) => !e.closed_book.parsed_ok || !e.oracle_statute.parsed_ok);
    if (!ex) return;
    const html = render({ replay, initialTaskId: ex.task_id });
    expect(html).toContain(C.UNPARSEABLE_NOTE);
    expect(html).toContain(`data-task-id="${ex.task_id}"`);
  });

  it("warns on an unexpected status and handles an empty replay", () => {
    const html = render({ replay: { ...replay, status: "something_else", examples: [] } });
    expect(html).toContain(C.DUEL_UNEXPECTED_STATUS);
    expect(html).toContain("duel-empty");
  });
});

describe("DuelReplayPanel (optional evidence fields)", () => {
  it("says what the base artifact does not carry instead of filling it in", () => {
    const html = render({ replay: base });
    expect(html).toContain(C.RUN_DATE_ABSENT_NOTE);
    expect(html).toContain(C.METRIC_NO_TOLERANCE);
    expect(html).toMatch(new RegExp(`data-testid="duel-run-date"><span class="[^"]*">${C.NOT_IN_ARTIFACT}`));
    expect(html).toMatch(new RegExp(`data-testid="duel-tolerance"><span class="[^"]*">${C.NOT_IN_ARTIFACT}`));
    expect(html).toMatch(new RegExp(`data-testid="duel-prompt-repro"><span class="[^"]*">${C.NOT_IN_ARTIFACT}`));
    expect(html).toContain(esc(C.PROMPT_HASH_NOTE));
    expect(html).not.toContain("duel-tally-closed_book-tolerance");
    expect(html).not.toContain("duel-curation");
    expect(html).not.toContain(C.LEGAL_HEADING);
    expect(html).not.toContain("duel-replay-extras");
    expect(html).not.toContain(VERDICT_LABEL.within_tolerance);
  });

  it("derives the zero-reference and scenario-premise observations from base fields, labelled as derived", () => {
    const zero = base.examples.find((e) => Number(truthTaxBrl(e)) === 0);
    const premise = base.examples.find((e) => e.proof_dag.some((s) => s.rule_id === PREMISE_RULE_ID));
    if (zero) expect(render({ replay: base, initialTaskId: zero.task_id })).toContain(DERIVED_NOTE.zero_truth);
    if (premise) {
      const html = render({ replay: base, initialTaskId: premise.task_id });
      expect(html).toContain(DERIVED_NOTE.premise_rule);
      expect(html).toContain("duel-derived-notes");
    }
  });

  it("shows tolerance, run dates, finish reason, annotations and unknown fields when the artifact has them", () => {
    const near = base.examples.find(
      (e) => e.oracle_statute.error_brl !== null && /^-?0\.0[1-5]$/.test(e.oracle_statute.error_brl),
    );
    const target = near ?? base.examples[0];
    const enriched = {
      ...base,
      accuracy_tolerance_brl: "0.05",
      run_date_utc: "2001-02-03",
      curation: { selection_rule: "Primeiros exemplos T6 e T7 com os dois braços gravados.", extra_rule: "x1" },
      runs: { arm1b_oracle_statute: { recorded_at_utc: "2001-02-04T05:06:07Z", source_sha256: "abc123" } },
      some_future_field: "valor-desconhecido",
      examples: base.examples.map((e) =>
        e.task_id !== target.task_id
          ? e
          : {
              ...e,
              annotations: [
                { kind: "legal_contestability", text: "Premissa contestável de teste.", citation: "fonte de teste" },
                { kind: "low_information", text: "Exemplo de baixo valor informativo." },
              ],
              future_example_field: 7,
              closed_book: { ...e.closed_book, finish_reason: "length", prompt_text: "linha 1\nlinha 2 do prompt completo" },
            },
      ),
    } as unknown as DuelReplay;
    const html = render({ replay: enriched, initialTaskId: target.task_id });

    // tolerance: labelled with the artifact value and field, after the strict column
    const label = C.METRIC_TOLERANCE(formatCentavos(5));
    expect(html).toContain(label);
    expect(html.indexOf(`<th scope="col">${C.METRIC_STRICT}</th>`)).toBeLessThan(html.indexOf(label));
    expect(html).toContain("accuracy_tolerance_brl");
    const tally = tallyReplay(enriched, 5);
    expect(html).toContain(`data-testid="duel-tally-oracle_statute-tolerance">${tally.oracle_statute.within_tolerance}<`);
    expect(strictCount(tally.oracle_statute)).toBe(strictCount(tallyReplay(base).oracle_statute));
    if (near) expect(html).toContain(esc(VERDICT_LABEL.within_tolerance));

    // run dates: replay-level for one arm, arm-level record for the other
    expect(html).not.toContain(C.RUN_DATE_ABSENT_NOTE);
    expect(html).toContain("2001-02-03");
    expect(html).toContain("2001-02-04T05:06:07Z");
    expect(html).toContain("runs.arm1b_oracle_statute.recorded_at_utc");
    expect(html).toContain("source_sha256");

    // finish reason and full prompt text
    expect(html).toContain(L.finishReason);
    expect(html).toContain("length");
    expect(html).toContain("linha 2 do prompt completo");

    // annotations: legal ones under their own heading and disclaimer
    expect(html).toContain(C.LEGAL_HEADING);
    expect(html).toContain(esc(C.LEGAL_SOURCE_NOTE));
    expect(html).toContain("Premissa contestável de teste.");
    expect(html).toContain("fonte de teste");
    expect(html).toContain("Exemplo de baixo valor informativo.");
    expect(html).toContain("duel-replay-curation");
    expect(html).toContain("Primeiros exemplos T6 e T7");
    expect(html).toContain("extra_rule");
    // an artifact contestability note replaces the screen's own premise observation
    expect(html).not.toContain(DERIVED_NOTE.premise_rule);

    // nothing is dropped because its name was not anticipated
    expect(html).toContain("some_future_field");
    expect(html).toContain("valor-desconhecido");
    expect(html).toContain("future_example_field");
  });
});
