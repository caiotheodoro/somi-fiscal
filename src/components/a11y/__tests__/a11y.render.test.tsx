/** @jsxRuntime automatic */
import type { ReactElement } from "react";
import { describe, expect, it } from "vitest";
import { renderToStaticMarkup } from "react-dom/server";
import {
  AnnouncerProvider,
  Disclosure,
  FiscalAbbr,
  ForeignText,
  LiveStatus,
  MAIN_CONTENT_ID,
  Money,
  RadioGroup,
  ScrollRegion,
  SkipLink,
  StatusLabel,
  Tabs,
  VisuallyHidden,
  YearSlider,
} from "../index";

/** Server-render markup checks: semantics only, no browser behaviour. */
const html = (node: ReactElement) => renderToStaticMarkup(node);

describe("static semantics", () => {
  it("SkipLink points at the main landmark in Portuguese", () => {
    const out = html(<SkipLink />);
    expect(out).toContain(`href="#${MAIN_CONTENT_ID}"`);
    expect(out).toContain("Pular para o conteúdo principal");
  });

  it("VisuallyHidden keeps real text and supports table captions", () => {
    expect(html(<VisuallyHidden as="caption">Comparativo</VisuallyHidden>)).toBe(
      '<caption class="a11y-sr-only">Comparativo</caption>',
    );
  });

  it("Money emits exact machine value and visible pt-BR text, no aria-label", () => {
    const out = html(<Money value="30751.22" />);
    expect(out).toContain('value="30751.22"');
    expect(out).toContain("R$\u00a030.751,22");
    expect(out).not.toContain("aria-label");
  });

  it("Money never shows a missing value as zero", () => {
    const out = html(<Money value={null} />);
    expect(out).not.toContain("R$");
    expect(out).toContain('aria-hidden="true">—');
    expect(out).toContain("valor não disponível");
  });

  it("ForeignText marks English engine formulas", () => {
    expect(html(<ForeignText>gross = net / (1 - rate)</ForeignText>)).toBe(
      '<span lang="en">gross = net / (1 - rate)</span>',
    );
  });

  it("FiscalAbbr expands known terms and never invents unknown ones", () => {
    expect(html(<FiscalAbbr term="CBS" expand />)).toBe(
      '<abbr class="a11y-abbr" title="Contribuição sobre Bens e Serviços">CBS</abbr> (Contribuição sobre Bens e Serviços)',
    );
    expect(html(<FiscalAbbr term="XYZ" />)).toBe("XYZ");
  });

  it("StatusLabel carries meaning in text with a decorative glyph", () => {
    const out = html(
      <StatusLabel tone="warn" srPrefix="Cobertura:">
        Alíquota estimada
      </StatusLabel>,
    );
    expect(out).toContain('<span aria-hidden="true">▲</span>');
    expect(out).toContain("Cobertura: ");
    expect(out).toContain("Alíquota estimada");
  });

  it("ScrollRegion is a named, focusable region", () => {
    const out = html(<ScrollRegion label="Tabela comparativa">x</ScrollRegion>);
    expect(out).toContain('role="region"');
    expect(out).toContain('aria-label="Tabela comparativa"');
    expect(out).toContain('tabindex="0"');
  });

  it("live regions exist before any message is sent", () => {
    const out = html(
      <AnnouncerProvider>
        <p>x</p>
      </AnnouncerProvider>,
    );
    expect(out).toContain('role="status" aria-live="polite" aria-atomic="true"');
    expect(out).toContain('role="alert" aria-live="assertive" aria-atomic="true"');
    expect(html(<LiveStatus message="Exibindo 2027" visible />)).toContain('role="status"');
  });
});

describe("widgets", () => {
  const tabs = [
    { id: "tm", label: "Máquina do tempo", panel: <p>painel A</p> },
    { id: "duel", label: "Duelo", panel: <p>painel B</p> },
    { id: "lab", label: "Cenários", panel: <p>painel C</p>, disabled: true },
  ];

  it("Tabs: one tab stop, selected tab wired to its panel", () => {
    const out = html(<Tabs label="Seções" tabs={tabs} defaultSelectedId="duel" />);
    expect(out).toContain('role="tablist" aria-label="Seções"');
    expect(out.match(/role="tab"/g)).toHaveLength(3);
    expect(out.match(/tabindex="0"/g)).toHaveLength(2); // selected tab + its panel
    expect(out.match(/aria-selected="true"/g)).toHaveLength(1);
    expect(out).toContain("painel B");
    expect(out).not.toContain("painel A");
    const panelId = /role="tabpanel" id="([^"]+)"/.exec(out)?.[1];
    expect(panelId).toBeTruthy();
    expect(out).toContain(`aria-controls="${panelId}"`);
    const labelledBy = /aria-labelledby="([^"]+)"/.exec(out)?.[1];
    expect(out).toContain(`id="${labelledBy}"`);
  });

  it("Tabs: a disabled or unknown selection falls back to the first enabled tab", () => {
    const out = html(<Tabs label="Seções" tabs={tabs} selectedId="lab" />);
    expect(out).toContain("painel A");
    expect(out).toContain('aria-disabled="true"');
  });

  it("Tabs: keepMounted hides inactive panels with the hidden attribute", () => {
    const out = html(<Tabs label="Seções" tabs={tabs} keepMounted />);
    expect(out.match(/role="tabpanel"/g)).toHaveLength(3);
    expect(out.match(/ hidden=""/g)).toHaveLength(2);
  });

  it("RadioGroup: native radios in fieldset/legend sharing one name", () => {
    const out = html(
      <RadioGroup
        legend="Operação"
        name="preset"
        value="b"
        onChange={() => {}}
        options={[
          { value: "a", label: "Indústria" },
          { value: "b", label: "Bebida", description: "Imposto Seletivo" },
        ]}
      />,
    );
    expect(out).toContain("<fieldset");
    expect(out).toContain("<legend>Operação</legend>");
    expect(out.match(/<input type="radio"[^>]* name="preset"/g)).toHaveLength(2);
    expect(out.match(/checked=""/g)).toHaveLength(1);
    expect(out).toContain('aria-describedby="preset-desc-1"');
    expect(out).toContain('id="preset-desc-1"');
    expect(out).not.toContain("role=");
  });

  it("YearSlider: labelled native range with Portuguese value text and step buttons", () => {
    const years = [2025, 2026, 2027, 2028, 2029, 2030, 2031, 2032, 2033];
    const out = html(
      <YearSlider
        label="Ano de referência"
        years={years}
        value={2027}
        onChange={() => {}}
        describeYear={(y) => (y > 2026 ? "Alíquota estimada" : undefined)}
      />,
    );
    const inputId = /<label for="([^"]+)"/.exec(out)?.[1];
    expect(out).toContain(`id="${inputId}" type="range" min="0" max="8" step="1"`);
    expect(out).toContain('aria-valuetext="2027, ano 3 de 9. Alíquota estimada"');
    expect(out).toContain('aria-label="Ano anterior"');
    expect(out).toContain('aria-label="Próximo ano"');
    expect(out).not.toContain("aria-disabled");
    expect(out.match(/<option/g)).toHaveLength(9);
  });

  it("YearSlider: edges use aria-disabled; empty list renders nothing", () => {
    const out = html(<YearSlider label="Ano" years={[2025, 2026]} value={2025} onChange={() => {}} />);
    expect(out.match(/aria-disabled="true"/g)).toHaveLength(1);
    expect(out).not.toContain(" disabled");
    expect(html(<YearSlider label="Ano" years={[]} value={2025} onChange={() => {}} />)).toBe("");
  });

  it("Disclosure: button state mirrors panel visibility and language", () => {
    const closed = html(
      <Disclosure summary="Saída bruta do modelo" contentLang="en" headingLevel={3}>
        raw
      </Disclosure>,
    );
    expect(closed).toContain("<h3");
    expect(closed).toContain('aria-expanded="false"');
    expect(closed).toContain('hidden="" lang="en"');
    const panelId = /aria-controls="([^"]+)"/.exec(closed)?.[1];
    expect(closed).toContain(`<div id="${panelId}"`);
    const open = html(<Disclosure summary="Prompt" defaultOpen>x</Disclosure>);
    expect(open).toContain('aria-expanded="true"');
    expect(open).not.toContain(" hidden=");
  });
});
