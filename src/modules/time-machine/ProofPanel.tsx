/** @jsxRuntime automatic @jsxImportSource react */
import type { PresetRow, PresetsData, ProofStep } from "@/lib/types";
import styles from "./TimeMachine.module.css";

type ProofPanelProps = {
  row: PresetRow;
  engine?: PresetsData["engine"];
};

/** Render a proof input or output exactly as the engine emitted it. */
export function formatProofValue(value: unknown): string {
  if (value === null || value === undefined) return "—";
  if (typeof value === "string") return value;
  if (typeof value === "number" || typeof value === "boolean") return String(value);
  if (Array.isArray(value)) return value.map(formatProofValue).join(", ");
  if (typeof value === "object") {
    return Object.entries(value as Record<string, unknown>)
      .map(([key, inner]) => `${key} = ${formatProofValue(inner)}`)
      .join(" · ");
  }
  return String(value);
}

function StepItem({ step }: { step: ProofStep }) {
  const inputs = Object.keys(step.inputs ?? {}).length > 0 ? formatProofValue(step.inputs) : null;
  return (
    <li className={styles.proofStep}>
      <p className={styles.proofCitation}>{step.citation}</p>
      <span className={styles.ruleId}>{step.rule_id}</span>
      <p className={styles.proofFormula} lang="en">
        {step.formula}
      </p>
      <dl className={styles.proofIo}>
        {inputs && (
          <>
            <dt>Entradas</dt>
            <dd>{inputs}</dd>
          </>
        )}
        <dt>Resultado</dt>
        <dd>{formatProofValue(step.output)}</dd>
      </dl>
    </li>
  );
}

/**
 * Built-in proof view: the ordered steps the engine recorded for one row.
 * `TimeMachine` renders this unless the host passes `renderProof`.
 */
export function ProofPanel({ row, engine }: ProofPanelProps) {
  const steps = row.proof_dag ?? [];
  return (
    <section className={styles.panel} aria-labelledby={`tm-proof-${row.year}`}>
      <div className={styles.panelHeader}>
        <h3 id={`tm-proof-${row.year}`} className={styles.sectionTitle}>
          Prova do cálculo de {row.year}
        </h3>
        <span className={styles.statLabel}>
          {steps.length} {steps.length === 1 ? "passo" : "passos"} · data-base {row.as_of}
        </span>
      </div>
      {steps.length === 0 ? (
        <p className={styles.empty}>O motor não registrou passos de prova para esta linha.</p>
      ) : (
        <ol className={styles.proofList}>
          {steps.map((step, index) => (
            <StepItem key={`${step.rule_id}-${index}`} step={step} />
          ))}
        </ol>
      )}
      {engine && (
        <p className={styles.provenance}>
          Gerado por <code>{engine.repo}</code> no commit <code>{engine.commit.slice(0, 7)}</code> (
          <code>{engine.source_path}</code>).
        </p>
      )}
    </section>
  );
}
