import { describe, expect, it } from "vitest";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import replayJson from "../../../public/data/duel-replay.json";
import type { DuelReplay } from "../../lib/types";
import { DuelReplayPanel } from "./DuelReplayPanel";
import { DUEL_CAVEAT, DUEL_UNEXPECTED_STATUS, L, UNPARSEABLE_NOTE } from "./copy";
import { formatBrl, truthTaxBrl } from "./duelMath";

const replay = replayJson as unknown as DuelReplay;
const render = (props: Parameters<typeof DuelReplayPanel>[0]) =>
  renderToStaticMarkup(createElement(DuelReplayPanel, props));
const esc = (s: string) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");

describe("DuelReplayPanel (server render)", () => {
  it("shows the caveat, engine truth, both predictions, errors and prompt hashes", () => {
    const ex = replay.examples[0];
    const html = render({ replay });
    expect(html).toContain(DUEL_CAVEAT);
    expect(html).not.toContain(DUEL_UNEXPECTED_STATUS);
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

  it("renders an unparseable side without inventing an amount", () => {
    const ex = replay.examples.find((e) => !e.closed_book.parsed_ok || !e.oracle_statute.parsed_ok);
    if (!ex) return;
    const html = render({ replay, initialTaskId: ex.task_id });
    expect(html).toContain(UNPARSEABLE_NOTE);
    expect(html).toContain(`data-task-id="${ex.task_id}"`);
  });

  it("warns on an unexpected status and handles an empty replay", () => {
    const html = render({ replay: { ...replay, status: "something_else", examples: [] } });
    expect(html).toContain(DUEL_UNEXPECTED_STATUS);
    expect(html).toContain("duel-empty");
  });
});
