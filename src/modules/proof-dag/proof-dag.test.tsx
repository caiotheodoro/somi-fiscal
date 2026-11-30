import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { ProofDagExplorer } from "./ProofDagExplorer";
import { buildProofGraph, entriesOf, graphToText, rowBadges, scopeOf } from "./model";

// Fixtures are the committed engine artifacts — never hand-typed proof steps.
const dataDir = resolve(__dirname, "../../../public/data");
const read = (name: string) => readFileSync(resolve(dataDir, name));
const presets = JSON.parse(read("presets.json").toString("utf8"));
const duel = JSON.parse(read("duel-replay.json").toString("utf8"));
const manifest = JSON.parse(read("artifact-manifest.json").toString("utf8"));

type Row = { year: number; proof_dag: any[]; coverage: any };
const preset = (id: string) => presets.presets.find((p: any) => p.id === id);
const row = (id: string, year: number): Row => preset(id).rows.find((r: Row) => r.year === year);
const allDags: { tag: string; dag: any[]; coverage?: any }[] = [
  ...presets.presets.flatMap((p: any) =>
    p.rows.map((r: Row) => ({ tag: `${p.id}/${r.year}`, dag: r.proof_dag, coverage: r.coverage })),
  ),
  ...duel.examples.map((e: any) => ({ tag: e.task_id, dag: e.proof_dag })),
];

describe("fixtures", () => {
  it("match the artifact manifest hashes", () => {
    for (const name of ["presets.json", "duel-replay.json"]) {
      const sha = createHash("sha256").update(read(name)).digest("hex");
      expect(sha).toBe(manifest.artifacts[name].sha256);
    }
  });
});

describe("buildProofGraph", () => {
  it("keeps every engine step, in engine order, with verbatim values", () => {
    expect(allDags.length).toBeGreaterThan(0);
    for (const { tag, dag, coverage } of allDags) {
      const g = buildProofGraph(dag, coverage);
      expect(g.rejected, tag).toBe(0);
      expect(g.nodes.map((n) => n.step.rule_id), tag).toEqual(dag.map((s) => s.rule_id));
      g.nodes.forEach((n, i) => {
        expect(n.step).toBe(dag[i]);
        expect(n.inputs.map((e) => e.key)).toEqual(Object.keys(dag[i].inputs));
        for (const e of [...n.inputs, ...n.outputs]) {
          if (typeof e.raw === "string") expect(e.text).toBe(e.raw);
        }
      });
    }
  });

  it("only links backwards, on identical non-zero values", () => {
    let total = 0;
    for (const { tag, dag } of allDags) {
      const g = buildProofGraph(dag);
      for (const l of g.links) {
        total += 1;
        expect(l.from, tag).toBeLessThan(l.to);
        expect(l.inferred).toBe(true);
        expect(Number(l.value)).not.toBe(0);
        expect(dag[l.to].inputs[l.inputKey]).toBe(l.value);
        const out = dag[l.from].output;
        expect(l.outputKey === null ? out : out[l.outputKey]).toBe(l.value);
      }
    }
    expect(total).toBeGreaterThan(0);
  });

  it("links the ADCT 128 step-down to the ICMS base step (industria-moveis 2029)", () => {
    const r = row("industria-moveis", 2029);
    const g = buildProofGraph(r.proof_dag, r.coverage);
    const down = g.nodes.find((n) => n.step.rule_id === "EC132_ADCT128_STEPDOWN_2029_2032")!;
    const icms = g.nodes.find((n) => n.step.rule_id === "LC87_ART13_ICMS_POR_DENTRO")!;
    expect(icms.dependsOn).toEqual([
      { from: down.index, to: icms.index, outputKey: null, inputKey: "rate", value: down.step.output, inferred: true },
    ]);
    expect(down.feeds).toEqual(icms.dependsOn);
  });

  it("drops malformed steps instead of repairing them", () => {
    const g = buildProofGraph([{ rule_id: "X" }, null, "nope"]);
    expect(g.nodes).toEqual([]);
    expect(g.rejected).toBe(3);
    expect(buildProofGraph(undefined).nodes).toEqual([]);
  });

  it("splits dict outputs and keeps scalars unkeyed", () => {
    expect(entriesOf("0.40")).toEqual([{ key: null, text: "0.40", kind: "decimal", raw: "0.40" }]);
    expect(entriesOf({ a: true, b: "1.00" }).map((e) => [e.key, e.text, e.kind])).toEqual([
      ["a", "true", "boolean"],
      ["b", "1.00", "decimal"],
    ]);
  });
});

describe("coverage", () => {
  it("row badges are the verbatim coverage labels", () => {
    for (const { coverage } of allDags) {
      if (!coverage) continue;
      expect(rowBadges(coverage).map((b) => b.label)).toEqual([
        coverage.cbs_ibs_is_arithmetic,
        coverage.legacy_tax_arithmetic,
        coverage.post_2026_reference_rates,
      ]);
    }
    expect(rowBadges(null)).toEqual([]);
  });

  it("display tone follows the label wording and never upgrades an out-of-scope row", () => {
    const tones = new Map<string, string>();
    for (const { coverage } of allDags) {
      if (!coverage) continue;
      for (const b of rowBadges(coverage)) tones.set(`${b.field}|${b.label}`, b.tone);
    }
    expect(Object.fromEntries(tones)).toEqual({
      "cbs_ibs_is_arithmetic|Método comparado com Receita": "verified",
      "cbs_ibs_is_arithmetic|Fora da conferência RFB": "neutral",
      "legacy_tax_arithmetic|Modelo próprio": "own_model",
      "post_2026_reference_rates|Alíquota estimada": "estimated",
      "post_2026_reference_rates|Alíquota estatutária": "statutory",
    });
  });

  it("legacy steps never receive the RFB-checked label", () => {
    for (const { dag, coverage } of allDags) {
      if (!coverage) continue;
      for (const n of buildProofGraph(dag, coverage).nodes) {
        const fields = n.badges.map((b) => b.field);
        if (n.scope !== "cbs_ibs_is") expect(fields).not.toContain("cbs_ibs_is_arithmetic");
        if (n.scope === "outside_receipt" || n.scope === "unclassified") expect(fields).toEqual([]);
      }
    }
  });

  it("classifies every rule present in the preset artifact; unknown ids stay unclassified", () => {
    const ids = new Set<string>(presets.presets.flatMap((p: any) => p.rows.flatMap((r: Row) => r.proof_dag.map((s) => s.rule_id))));
    const unclassified = [...ids].filter((id) => scopeOf(id) === "unclassified");
    expect(unclassified).toEqual(["EXPORT_IMMUNITY_ALL_REGIMES"]);
    expect(scopeOf("SOME_FUTURE_RULE")).toBe("unclassified");
  });
});

describe("ProofDagExplorer (static render)", () => {
  const esc = (s: string) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");

  it("renders citation, formula, inputs, outputs and coverage of every step when expanded", () => {
    const r = row("industria-moveis", 2029);
    const html = renderToStaticMarkup(
      createElement(ProofDagExplorer, { steps: r.proof_dag, coverage: r.coverage, defaultExpandAll: true }),
    );
    for (const s of r.proof_dag) {
      expect(html).toContain(esc(s.rule_id));
      expect(html).toContain(esc(s.citation));
      expect(html).toContain(esc(s.formula));
      for (const k of Object.keys(s.inputs)) expect(html).toContain(`>${k}</th>`);
    }
    expect(html).toContain(esc(r.coverage.scope_note));
    expect(html).toContain(r.coverage.post_2026_reference_rates);
    expect(html).toContain("inferidos pela interface");
    expect(html.indexOf(r.proof_dag[0].rule_id)).toBeLessThan(html.indexOf(r.proof_dag[1].rule_id));
  });

  it("selects one step at a time by default and marks it aria-current", () => {
    const r = row("industria-moveis", 2025);
    const html = renderToStaticMarkup(
      createElement(ProofDagExplorer, { steps: r.proof_dag, coverage: r.coverage, initialStep: 1 }),
    );
    expect(html.match(/aria-current="step"/g)).toHaveLength(1);
    expect(html).toContain(`Passo 2 de ${r.proof_dag.length}`);
    expect(html).toContain(esc(r.proof_dag[1].formula));
    expect(html).not.toContain(esc(r.proof_dag[2].formula));
  });

  it("states the estimated-rate caveat only where the row's own label says estimated", () => {
    const render = (r: Row) =>
      renderToStaticMarkup(createElement(ProofDagExplorer, { steps: r.proof_dag, coverage: r.coverage }));
    let estimated = 0;
    let other = 0;
    for (const p of presets.presets) {
      for (const r of p.rows as Row[]) {
        const html = render(r);
        const isEstimated = /estimad/i.test(r.coverage.post_2026_reference_rates);
        expect(html.includes('data-testid="proof-estimate-note"'), `${p.id}/${r.year}`).toBe(isEstimated);
        expect(html).toContain(`data-proof-estimated-rates="${isEstimated}"`);
        if (isEstimated) estimated += 1;
        else other += 1;
      }
    }
    expect(estimated).toBeGreaterThan(0);
    expect(other).toBeGreaterThan(0);
    // no coverage object: no caveat is invented
    const bare = renderToStaticMarkup(createElement(ProofDagExplorer, { steps: row("industria-moveis", 2029).proof_dag }));
    expect(bare).not.toContain("proof-estimate-note");
  });

  it("keeps the reading notes and the selector contract", () => {
    const r = row("industria-moveis", 2029);
    const html = renderToStaticMarkup(
      createElement(ProofDagExplorer, { steps: r.proof_dag, coverage: r.coverage }),
    );
    expect(html).toContain('data-testid="proof-dag"');
    expect(html).toContain(`data-proof-steps="${r.proof_dag.length}"`);
    expect(html).toContain("Como ler esta prova");
    expect(html).toContain("sem arredondamento");
    expect(html).toContain("não soma, não arredonda e não recalcula");
    expect(html).toContain("A associação de um rótulo a cada passo é feita pela interface");
    expect(html).toContain("fixadas em lei");
    expect(html).not.toContain("!<");
    expect(html).not.toMatch(/split payment (está|esta) em vigor/i);
  });

  it("shows an honest empty state and never invents steps", () => {
    const html = renderToStaticMarkup(createElement(ProofDagExplorer, { steps: [] }));
    expect(html).toContain("não emitiu passos de prova");
    expect(html).not.toContain("<ol");
  });

  it("copy text carries the verbatim engine strings", () => {
    const r = row("bebida-acucarada", 2027);
    const text = graphToText(buildProofGraph(r.proof_dag));
    for (const s of r.proof_dag) {
      expect(text).toContain(s.citation);
      expect(text).toContain(s.formula);
    }
  });
});
