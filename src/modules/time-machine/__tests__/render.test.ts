import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import presetsJson from "../../../../public/data/presets.json";
import type { PresetsData } from "../../../lib/types";
import { formatBrl } from "../money";
import { TimeMachine, type TimeMachineProps } from "../TimeMachine";

const data = presetsJson as unknown as PresetsData;
const render = (props: TimeMachineProps = {}) => renderToStaticMarkup(createElement(TimeMachine, { data, ...props }));
const text = (html: string) =>
  html
    .replace(/<[^>]+>/g, " ")
    .replace(/&amp;/g, "&")
    .replace(/&quot;/g, '"')
    .replace(/&#x27;/g, "'")
    // Collapse layout whitespace only; the non-breaking space inside "R$ 1,00" must survive.
    .replace(/[ \t\r\n]+/g, " ");

describe("TimeMachine (server render)", () => {
  it("renders every preset, every year and every engine amount of the selected preset", () => {
    const html = render();
    const body = text(html);
    for (const preset of data.presets) expect(body).toContain(preset.label);
    const first = data.presets[0];
    for (const row of first.rows) {
      expect(body).toContain(String(row.year));
      for (const field of ["legacy_tax_brl", "highlighted_tax_brl", "net_cash_payable_brl", "total_invoice_brl"] as const) {
        expect(body, `${row.year} ${field}`).toContain(formatBrl(row.answer[field]));
      }
    }
    expect(body).toContain("Exportar CSV");
    expect(body).toContain(data.engine.commit.slice(0, 7));
  });

  it("shows the selected row's citations, coverage labels and scope note", () => {
    const body = text(render({ initialPresetId: "bebida-acucarada", initialYear: 2029 }));
    const row = data.presets.find((preset) => preset.id === "bebida-acucarada")!.rows.find((r) => r.year === 2029)!;
    for (const step of row.proof_dag) {
      expect(body).toContain(step.citation);
      expect(body).toContain(step.rule_id);
    }
    expect(body).toContain(row.coverage.cbs_ibs_is_arithmetic);
    expect(body).toContain(row.coverage.legacy_tax_arithmetic);
    expect(body).toContain(row.coverage.post_2026_reference_rates);
    expect(body).toContain(row.coverage.scope_note);
    expect(body).toContain("Transição: ICMS/ISS encolhem, IBS cresce");
  });

  it("labels estimated reference rates only on rows the engine marks as estimated", () => {
    expect(text(render({ initialYear: 2025 }))).not.toContain("Alíquotas de referência estimadas.");
    expect(text(render({ initialYear: 2026 }))).not.toContain("Alíquotas de referência estimadas.");
    const y2030 = text(render({ initialYear: 2030 }));
    expect(y2030).toContain("Alíquotas de referência estimadas.");
    expect(y2030).toContain(String(data.rate_schedule.schedule_id));
  });

  it("explains the 2026 gap between highlighted tax and cash", () => {
    expect(text(render({ initialYear: 2026 }))).toContain("é diferente do total destacado");
    expect(text(render({ initialYear: 2027 }))).not.toContain("é diferente do total destacado");
  });

  it("declares a legacy proof gap only on rows that have one, and never blames a tax the proof does cite", () => {
    const moveis = text(render({ initialPresetId: "industria-moveis", initialYear: 2025 }));
    expect(moveis).toContain("Lacuna de prova legada.");
    expect(moveis).toContain("a prova não registra passo de IPI");
    for (const id of ["servico-tecnologia", "cesta-reducao", "exportacao"]) {
      for (const year of data.years) {
        expect(text(render({ initialPresetId: id, initialYear: year })), `${id} ${year}`).not.toContain(
          "Lacuna de prova legada.",
        );
      }
    }
    expect(text(render({ initialPresetId: "industria-moveis", initialYear: 2033 }))).not.toContain(
      "Lacuna de prova legada.",
    );
  });

  it("hands the selected row to a host proof renderer", () => {
    const html = render({
      initialPresetId: "exportacao",
      initialYear: 2031,
      initialBaselineYear: 2026,
      renderProof: ({ preset, row, baselineRow }) =>
        createElement("div", { id: "host-proof" }, `${preset.id}|${row.year}|${baselineRow?.year}|${row.proof_dag.length}`),
    });
    expect(html).toContain('<div id="host-proof">exportacao|2031|2026|1</div>');
    expect(html).not.toContain("Prova do cálculo de");
  });

  it("falls back to valid selections and survives an empty artifact", () => {
    expect(text(render({ initialPresetId: "nope", initialYear: 1990 }))).toContain(`${data.presets[0].label} em 2025`);
    const empty = text(render({ data: { ...data, presets: [] } }));
    expect(empty).toContain("não puderam ser carregados");
  });

  it("makes none of the forbidden product claims", () => {
    for (const preset of data.presets) {
      for (const year of data.years) {
        const body = text(render({ initialPresetId: preset.id, initialYear: year })).toLowerCase();
        for (const banned of ["split payment", "multa", "intercept", "cada centavo", "todo centavo", "contagem regressiva"]) {
          expect(body, `${preset.id} ${year} ${banned}`).not.toContain(banned);
        }
        // A bare "75%" (the art. 44 penalty rate), as opposed to a rate such as "9,75%".
        expect(body, `${preset.id} ${year} 75%`).not.toMatch(/(^|[^\d,.])75\s?%/);
      }
    }
  });
});
