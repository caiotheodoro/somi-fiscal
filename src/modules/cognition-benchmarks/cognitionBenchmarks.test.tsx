/** @jsxRuntime automatic */
import * as React from "react";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import {
  BrazilReformTimeline,
  ModelAccuracyBenchmark,
  SpedArchitectureChart,
  TransitionShockChart,
  getFlagshipDeltaPair,
  getModelScorecardSeries,
  getReplayHighlights,
  getTransitionSeries,
} from "@/modules/cognition-benchmarks";

// Vitest runs Vite's classic JSX transform on components without `import React from "react"`.
(globalThis as { React?: typeof React }).React = React;

const renderHtml = (component: () => ReturnType<typeof createElement>) =>
  renderToStaticMarkup(createElement(component));

describe("BrazilReformTimeline (server render)", () => {
  it("renders accessible heading, 5 interactive statutory phase buttons, and legal citations", () => {
    const html = renderHtml(BrazilReformTimeline);

    expect(html).toContain('data-testid="bench-timeline"');
    expect(html).toContain("<h2");
    expect(html).toContain("Sete anos com dois regimes na mesma nota");

    // Pain stats & legal anchors
    expect(html).toContain("1.501 h/ano");
    expect(html).toContain("517 mil normas");
    expect(html).toContain("EC 132/2023");
    expect(html).toContain("LC 214/2025");
    expect(html).toContain("LC 123");

    // All 5 phases rendered as interactive toggle buttons inside an ordered list
    expect(html).toContain("<ol");
    const phaseButtons = html.match(/id="cb-phase-btn-[^"]+"/g) ?? [];
    expect(phaseButtons).toHaveLength(5);
    expect(html).toContain('id="cb-phase-btn-2025"');
    expect(html).toContain('id="cb-phase-btn-2026"');
    expect(html).toContain('id="cb-phase-btn-2027-2028"');
    expect(html).toContain('id="cb-phase-btn-2029-2032"');
    expect(html).toContain('id="cb-phase-btn-2033"');

    // Default active phase is the 2029-2032 dual-regime window, announced politely
    expect(html.match(/aria-pressed="true"/g)).toHaveLength(1);
    expect(html.match(/aria-pressed="false"/g)).toHaveLength(4);
    expect(html).toContain('aria-live="polite"');
    expect(html).toContain("ADCT art. 128");
  });
});

describe("TransitionShockChart (server render)", () => {
  it("renders accessible SVG trajectory, interactive toggles, flagship deltas, and Senate rate bands", () => {
    const html = renderHtml(TransitionShockChart);
    const { industryRel, techRel } = getFlagshipDeltaPair();

    expect(html).toContain('data-testid="bench-sector-shock"');
    expect(html).toContain("<h3");
    expect(html).toContain(industryRel);
    expect(html).toContain(techRel);

    // Accessible SVG chart with role="img" and descriptive aria-label
    expect(html).toMatch(/<svg[^>]*role="img"[^>]*aria-label="[^"]+"/);
    expect(html).toContain("Carga sobre preço líquido (%)");
    expect(html).toContain("Ano da operação");
    expect(html).toContain("Recuo temporário em 2027");

    // Interactive scope toggles (default: focus 2 sectors), Senate band toggle (default ON), and 9 year buttons
    expect(html).toContain("Indústria e TI");
    expect(html).toContain("Todos os 5 setores");
    expect(html).toMatch(/Faixa Senado \(24,5% a 28(?:,0)?%\)/);
    expect(html).toContain('role="group" aria-label="Setores exibidos no gráfico"');
    expect(html).toContain('role="group" aria-label="Inspecionar ano da transição"');
    for (const year of [2025, 2026, 2027, 2028, 2029, 2030, 2031, 2032, 2033]) {
      expect(html).toContain(`>${year}</button>`);
    }

    // Default active year (2033) live readout shows exact engine BRL outputs and Senate sensitivity range
    expect(html).toContain('aria-live="polite"');
    expect(html).toContain("26.500,00");
    expect(html).toContain("21.200,00");
    expect(html).toContain("24.500,00");
    expect(html).toContain("28.000,00");
    expect(html).toContain("19.600,00");
    expect(html).toContain("22.400,00");

    // Mandatory rate-estimate and Simples Nacional scope caveats
    expect(html).toContain("estimativas de referência");
    expect(html).toContain("não lei definitiva");
    expect(html).toContain("Simples Nacional fora do escopo");
  });
});

describe("ModelAccuracyBenchmark (server render)", () => {
  it("renders accessible bar SVGs, interactive split/metric toggles, exact 9.897/10.000 RFB parity, and pilot caveats", () => {
    const html = renderHtml(ModelAccuracyBenchmark);

    expect(html).toContain('data-testid="bench-model-accuracy"');
    expect(html).toContain('<h3 id="bench-model-accuracy-title"');
    expect(html).toContain("Modelos de linguagem erram ao centavo, mesmo com a lei no prompt");

    // Two accessible SVG bar panels (closed-book vs full statute)
    const svgRoles = html.match(/<svg[^>]*role="img"[^>]*aria-label="[^"]+"/g) ?? [];
    expect(svgRoles).toHaveLength(2);
    expect(html).toContain("Sem texto da lei");
    expect(html).toContain("Com texto integral da lei");
    expect(html).toContain("arm0_parametric");
    expect(html).toContain("arm1b_oracle_statute");

    // Interactive split & metric toggle groups
    expect(html).toContain('role="group" aria-label="Selecionar split do piloto"');
    expect(html).toContain("val_cal (3 modelos)");
    expect(html).toContain("dev (deepseek)");
    expect(html).toContain('role="group" aria-label="Selecionar métrica de acerto"');
    expect(html).toContain("Ao centavo (");
    expect(html).toContain("0,05");
    expect(html.match(/aria-pressed="true"/g)).toHaveLength(2);
    expect(html.match(/aria-pressed="false"/g)).toHaveLength(2);

    // All 3 recorded LLMs + deterministic engine + stale_law floor
    expect(html).toContain("contabench");
    expect(html).toContain("100,0%");
    expect(html).toContain("deepseek-v4.1-flash");
    expect(html).toContain("qwen3.8-flash");
    expect(html).toContain("glm-5.3-flash");
    expect(html).toContain("51 / 26");
    expect(html).toContain("stale_law");
    expect(html).toContain("52,8%");

    // Exact RFB differential receipt (9.897 / 10.000, 0 discrepancies at R$ 0,00) + negative control (11 / 986)
    expect(html).toContain("9.897");
    expect(html).toContain("10.000");
    expect(html).toContain("0 dif. em 9.897 vetores RFB");
    expect(html).toContain("11 falhas em 986 vetores");
    expect(html).not.toContain("986/986");

    // Concrete recorded duel callouts (dev_T6_0007 and dev_T6_0000)
    expect(html).toContain("dev_T6_0007");
    expect(html).toContain("13.326,61");
    expect(html).toContain("dev_T6_0000");
    expect(html).toContain("939,30");

    // Non-ranking & recorded-replay caveats
    expect(html).toContain("test_frozen");
    expect(html).toContain("não são chamadas ao vivo");
    expect(html).toContain("não ranqueia LLMs entre si");
  });
});

describe("SpedArchitectureChart (server render)", () => {
  it("renders accessible 54-world SVG grids, 54/54 & 45/54 outcomes, Zenodo DOI link, and exploratory outside-code caveat", () => {
    const html = renderHtml(SpedArchitectureChart);

    expect(html).toContain('data-testid="bench-sped-study"');
    expect(html).toContain('<h3 id="cb-sped-title"');
    expect(html).toContain("54 de 54 mundos");

    // Two accessible 54-cell SVG grids (54 rects each = 108 total)
    const svgRoles = html.match(/<svg[^>]*role="img"[^>]*aria-label="[^"]+"/g) ?? [];
    expect(svgRoles).toHaveLength(2);
    expect(html.match(/<rect\b/g)).toHaveLength(108);

    // Exact verified SPED preprint outcomes and statutory anchor
    expect(html).toContain("54 / 54");
    expect(html).toContain("0 derrotas");
    expect(html).toContain("45 / 54");
    expect(html).toContain("mais caro");
    expect(html).toContain("9 mundos restantes");
    expect(html).toContain("Lei 8.218/1991, art. 12");
    expect(html).toContain("Priced, not passed");

    // External Zenodo DOI link with safe target/rel attributes
    expect(html).toContain('href="https://doi.org/10.5281/zenodo.24697525"');
    expect(html).toContain('target="_blank"');
    expect(html).toContain('rel="noopener noreferrer"');

    // Mandatory exploratory / non-peer-reviewed / outside-submitted-code boundary
    expect(html).toContain("Pesquisa complementar exploratória");
    expect(html).toContain("não revisada por pares");
    expect(html).toContain("fora do escopo do código submetido");
    expect(html.toLowerCase()).not.toContain("malha");
  });
});

describe("cognition-benchmarks selectors (artifact ground truth)", () => {
  it("builds exact 5-preset trajectories and 2033 Senate sensitivity bands", () => {
    const series = getTransitionSeries();
    expect(series).toHaveLength(5);

    const byId = new Map(series.map((item) => [item.id, item]));
    const ind = byId.get("industria-moveis")!;
    const tech = byId.get("servico-tecnologia")!;
    const exp = byId.get("exportacao")!;

    expect(ind.points).toHaveLength(9);
    expect(ind.points[0].amountCents).toBe(4748371);
    expect(ind.points[ind.points.length - 1].amountCents).toBe(2650000);
    expect(ind.band2033.lowBrl).toContain("24.500,00");
    expect(ind.band2033.highBrl).toContain("28.000,00");

    expect(tech.points[0].amountCents).toBe(1329446);
    expect(tech.points[tech.points.length - 1].amountCents).toBe(2120000);
    expect(tech.band2033.lowBrl).toContain("19.600,00");
    expect(tech.band2033.highBrl).toContain("22.400,00");

    expect(exp.points.every((pt) => pt.amountCents === 0)).toBe(true);
  });

  it("extracts exact RFB 9,897/10,000 parity, 11/986 negative control, and 3-model val_cal scores", () => {
    const valCal = getModelScorecardSeries("val_cal");
    expect(valCal.rfbVectors).toBe(10000);
    expect(valCal.rfbCompared).toBe(9897);
    expect(valCal.rfbDiscrepancies).toBe(0);
    expect(valCal.rfbToleranceBrl).toBe("0.00");
    expect(valCal.rfbDbVersion).toBe("V0073");
    expect(valCal.negDiscrepancies).toBe(11);
    expect(valCal.negCompared).toBe(986);

    expect(valCal.deterministic.statuteCentavo).toBe(1);
    expect(valCal.staleLawScore).toBeCloseTo(0.5282, 4);
    expect(valCal.models).toHaveLength(3);

    const byName = new Map(valCal.models.map((m) => [m.shortName, m]));
    expect(byName.get("deepseek-v4.1-flash")?.closedCentavo).toBeCloseTo(0.4273, 4);
    expect(byName.get("deepseek-v4.1-flash")?.statuteCentavo).toBeCloseTo(0.8, 4);
    expect(byName.get("qwen3.8-flash")?.closedCentavo).toBeCloseTo(0.3455, 4);
    expect(byName.get("qwen3.8-flash")?.statuteCentavo).toBeCloseTo(0.7091, 4);
    expect(byName.get("glm-5.3-flash")?.closedCentavo).toBeCloseTo(0.2364, 4);
    expect(byName.get("glm-5.3-flash")?.statuteCentavo).toBeCloseTo(0.5091, 4);
    expect(byName.get("glm-5.3-flash")?.nUnparseableClosed).toBe(51);
    expect(byName.get("glm-5.3-flash")?.nTruncatedClosed).toBe(50);

    const dev = getModelScorecardSeries("dev");
    expect(dev.models).toHaveLength(1);
    expect(dev.models[0].closedCentavo).toBeCloseTo(0.4636, 4);
    expect(dev.models[0].statuteCentavo).toBeCloseTo(0.7545, 4);
  });

  it("extracts exact recorded duel highlights for dev_T6_0007 and dev_T6_0000", () => {
    const highlights = getReplayHighlights();
    expect(highlights.map((h) => h.taskId)).toEqual(["dev_T6_0007", "dev_T6_0000"]);

    const [t7, t0] = highlights;
    expect(t7.closedBook.errorCentavos).toBe(1332661);
    expect(t7.oracleStatute.errorCentavos).toBe(1);
    expect(t0.closedBook.errorCentavos).toBe(182430);
    expect(t0.oracleStatute.errorCentavos).toBe(93930);
  });
});
