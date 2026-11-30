/**
 * Proof-DAG model — pure, UI-free helpers.
 *
 * Input is exactly what contabench emits per row: an ordered list of
 * `ProofStep { rule_id, citation, formula, inputs, output }` plus the row's
 * `Coverage` labels. Nothing here computes tax; values are passed through
 * verbatim as the engine serialised them.
 *
 * The engine does NOT emit explicit edges. Two orderings are exposed:
 *  1. `index` — the engine's emission order (fact).
 *  2. `dependsOn` / `feeds` — links INFERRED by exact value equality between
 *     an earlier step's output and a later step's input. They are always
 *     flagged `inferred: true` and the UI must say so.
 */
import type { Coverage, ProofStep } from "@/lib/types";

export type ValueEntry = {
  /** Key as emitted by the engine; `null` when the output is a bare scalar. */
  key: string | null;
  /** Verbatim rendering of the engine value (no rounding, no reformatting). */
  text: string;
  kind: "decimal" | "boolean" | "integer" | "text" | "null" | "json";
  raw: unknown;
};

export type InferredLink = {
  from: number;
  to: number;
  outputKey: string | null;
  inputKey: string;
  value: string;
  inferred: true;
};

export type CoverageScope = "cbs_ibs_is" | "legacy" | "outside_receipt" | "unclassified";

export type CoverageBadge = {
  field: keyof Omit<Coverage, "scope_note">;
  /** Verbatim label from the row's coverage object. */
  label: string;
  tone: "verified" | "own_model" | "statutory" | "estimated" | "neutral";
};

export type ProofNode = {
  index: number;
  domId: string;
  step: ProofStep;
  inputs: ValueEntry[];
  outputs: ValueEntry[];
  dependsOn: InferredLink[];
  feeds: InferredLink[];
  scope: CoverageScope;
  badges: CoverageBadge[];
};

export type ProofGraph = {
  nodes: ProofNode[];
  links: InferredLink[];
  /** Steps whose shape was not a ProofStep and were dropped (never repaired). */
  rejected: number;
};

const DECIMAL_RE = /^-?\d+\.\d+$/;
const NUMERIC_RE = /^-?\d+(\.\d+)?$/;

function isPlainObject(v: unknown): v is Record<string, unknown> {
  return typeof v === "object" && v !== null && !Array.isArray(v);
}

export function toEntry(key: string | null, raw: unknown): ValueEntry {
  if (raw === null || raw === undefined) return { key, text: "—", kind: "null", raw };
  if (typeof raw === "boolean") return { key, text: raw ? "true" : "false", kind: "boolean", raw };
  if (typeof raw === "number") {
    return { key, text: String(raw), kind: Number.isInteger(raw) ? "integer" : "decimal", raw };
  }
  if (typeof raw === "string") {
    return { key, text: raw, kind: DECIMAL_RE.test(raw) ? "decimal" : "text", raw };
  }
  return { key, text: JSON.stringify(raw), kind: "json", raw };
}

export function entriesOf(value: unknown): ValueEntry[] {
  if (isPlainObject(value)) {
    return Object.keys(value).map((k) => toEntry(k, value[k]));
  }
  return [toEntry(null, value)];
}

export function isProofStep(v: unknown): v is ProofStep {
  return (
    isPlainObject(v) &&
    typeof v.rule_id === "string" &&
    typeof v.citation === "string" &&
    typeof v.formula === "string" &&
    isPlainObject(v.inputs) &&
    "output" in v
  );
}

/** A value may carry an inferred link only if it is a non-zero numeric string. */
function linkable(entry: ValueEntry): boolean {
  if (typeof entry.raw !== "string" || !NUMERIC_RE.test(entry.raw)) return false;
  return Number(entry.raw) !== 0;
}

/**
 * Which coverage label is relevant to a rule. This is a presentation mapping
 * maintained here (the engine attaches coverage per ROW, not per step). Any
 * rule_id not listed is `unclassified` and gets no per-step badge.
 */
const RULE_SCOPE: Record<string, CoverageScope> = {
  // CBS / IBS / Imposto Seletivo arithmetic
  LC214_ART12_POR_FORA: "cbs_ibs_is",
  LC214_ART348_2026_TEST_WAIVER: "cbs_ibs_is",
  LC214_2027_CBS_FULL_PIS_EXTINCT: "cbs_ibs_is",
  EC132_2033_FULL_DUAL_VAT: "cbs_ibs_is",
  LC214_ART409_IMPOSTO_SELETIVO: "cbs_ibs_is",
  LC214_REDUCED_RATES_ANNEXES: "cbs_ibs_is",
  // Legacy ICMS / ISS / PIS / COFINS arithmetic
  STF_TEMA69_ICMS_EX_PIS_COFINS: "legacy",
  LC87_ART13_ICMS_POR_DENTRO: "legacy",
  LC116_ART7_ISS_BASE: "legacy",
  LEI10637_10833_PIS_COFINS_NC: "legacy",
  LEI9718_9715_PIS_COFINS_CUM: "legacy",
  EC132_ADCT128_STEPDOWN_2029_2032: "legacy",
  // Credits: the row scope_note states the RFB comparison does not cover them
  LC214_ART47_SPLIT_PAYMENT_CREDIT: "outside_receipt",
  LC214_ART57_PERSONAL_CONSUMPTION: "outside_receipt",
};

export function scopeOf(ruleId: string): CoverageScope {
  return RULE_SCOPE[ruleId] ?? "unclassified";
}

function toneOf(field: CoverageBadge["field"], label: string): CoverageBadge["tone"] {
  const l = label.toLocaleLowerCase("pt-BR");
  // "verified" is a display tone only (solid marker). The label text stays verbatim; the tone
  // never upgrades what the label says. "Fora da conferência RFB" must stay neutral.
  if (field === "cbs_ibs_is_arithmetic") {
    if (l.includes("fora")) return "neutral";
    return l.includes("conferido") || l.includes("comparado") ? "verified" : "neutral";
  }
  if (field === "legacy_tax_arithmetic") return l.includes("modelo") ? "own_model" : "neutral";
  if (l.includes("estimad")) return "estimated";
  if (l.includes("estatut")) return "statutory";
  return "neutral";
}

export function badge(field: CoverageBadge["field"], coverage: Coverage): CoverageBadge | null {
  const label = coverage[field];
  if (typeof label !== "string" || label.trim() === "") return null;
  return { field, label, tone: toneOf(field, label) };
}

/** Row-level badges, verbatim from the coverage object, in a stable order. */
export function rowBadges(coverage: Coverage | null | undefined): CoverageBadge[] {
  if (!coverage) return [];
  const fields: CoverageBadge["field"][] = [
    "cbs_ibs_is_arithmetic",
    "legacy_tax_arithmetic",
    "post_2026_reference_rates",
  ];
  return fields.map((f) => badge(f, coverage)).filter((b): b is CoverageBadge => b !== null);
}

export function stepBadges(scope: CoverageScope, coverage: Coverage | null | undefined): CoverageBadge[] {
  if (!coverage) return [];
  const pick: CoverageBadge["field"][] =
    scope === "cbs_ibs_is"
      ? ["cbs_ibs_is_arithmetic", "post_2026_reference_rates"]
      : scope === "legacy"
        ? ["legacy_tax_arithmetic"]
        : [];
  return pick.map((f) => badge(f, coverage)).filter((b): b is CoverageBadge => b !== null);
}

export const COVERAGE_FIELD_LABEL: Record<CoverageBadge["field"], string> = {
  cbs_ibs_is_arithmetic: "Aritmética CBS/IBS/IS",
  legacy_tax_arithmetic: "Aritmética dos tributos legados",
  post_2026_reference_rates: "Alíquotas de referência pós-2026",
};

export const SCOPE_LABEL: Record<CoverageScope, string> = {
  cbs_ibs_is: "CBS / IBS / IS",
  legacy: "Tributos legados",
  outside_receipt: "Fora da conferência da Receita",
  unclassified: "Sem classificação por passo",
};

export function buildProofGraph(
  steps: readonly unknown[] | null | undefined,
  coverage?: Coverage | null,
): ProofGraph {
  const nodes: ProofNode[] = [];
  let rejected = 0;
  for (const raw of steps ?? []) {
    if (!isProofStep(raw)) {
      rejected += 1;
      continue;
    }
    const index = nodes.length;
    const scope = scopeOf(raw.rule_id);
    nodes.push({
      index,
      domId: `passo-${index + 1}`,
      step: raw,
      inputs: Object.keys(raw.inputs).map((k) => toEntry(k, raw.inputs[k])),
      outputs: entriesOf(raw.output),
      dependsOn: [],
      feeds: [],
      scope,
      badges: stepBadges(scope, coverage),
    });
  }

  const links: InferredLink[] = [];
  for (const node of nodes) {
    for (const input of node.inputs) {
      if (input.key === null || !linkable(input)) continue;
      // nearest earlier step whose output carries exactly this value
      for (let i = node.index - 1; i >= 0; i -= 1) {
        const hit = nodes[i].outputs.find((o) => linkable(o) && o.raw === input.raw);
        if (!hit) continue;
        const link: InferredLink = {
          from: i,
          to: node.index,
          outputKey: hit.key,
          inputKey: input.key,
          value: input.text,
          inferred: true,
        };
        links.push(link);
        node.dependsOn.push(link);
        nodes[i].feeds.push(link);
        break;
      }
    }
  }
  return { nodes, links, rejected };
}

/** Plain-text summary used for the copy button; verbatim engine values. */
export function graphToText(graph: ProofGraph): string {
  return graph.nodes
    .map((n) => {
      const ins = n.inputs.map((e) => `${e.key} = ${e.text}`).join("; ") || "—";
      const outs = n.outputs.map((e) => (e.key ? `${e.key} = ${e.text}` : e.text)).join("; ");
      return [
        `${n.index + 1}. ${n.step.rule_id}`,
        `   Citação: ${n.step.citation}`,
        `   Fórmula: ${n.step.formula}`,
        `   Entradas: ${ins}`,
        `   Saída: ${outs}`,
      ].join("\n");
    })
    .join("\n");
}
