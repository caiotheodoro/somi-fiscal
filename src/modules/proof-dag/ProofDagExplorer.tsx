/** @jsxRuntime automatic @jsxImportSource react */
"use client";

import { useCallback, useEffect, useId, useMemo, useRef, useState } from "react";
import type { KeyboardEvent } from "react";
import type { Coverage, ProofStep } from "@/lib/types";
import {
  COVERAGE_FIELD_LABEL,
  SCOPE_LABEL,
  buildProofGraph,
  graphToText,
  rowBadges,
} from "./model";
import type { CoverageBadge, InferredLink, ProofNode, ValueEntry } from "./model";
import styles from "./ProofDagExplorer.module.css";

export type ProofDagExplorerProps = {
  /** Proof steps exactly as emitted by contabench for one row, in engine order. */
  steps: readonly ProofStep[] | null | undefined;
  /** Coverage labels of the same row. */
  coverage?: Coverage | null;
  /** Visible heading. */
  title?: string;
  /** Free-text context shown beside the heading, e.g. "Indústria de móveis · 2029". */
  contextLabel?: string;
  /** Heading level for the title (sub-headings use level + 1). */
  headingLevel?: 2 | 3 | 4;
  /** Zero-based step selected on mount. */
  initialStep?: number;
  /** Render every step expanded on mount. */
  defaultExpandAll?: boolean;
  className?: string;
};

/**
 * Shown only when the row's coverage label for post-2026 reference rates is the
 * "estimated" one. It restates the label; it adds no rate, date or legal claim.
 */
const ESTIMATED_RATES_NOTE =
  "Esta linha usa alíquotas de referência estimadas para depois de 2026. São estimativas, não alíquotas " +
  "fixadas em lei. Os passos mostram a conta feita com elas; se as alíquotas definitivas forem outras, " +
  "os valores mudam.";

const NOTES_TITLE = "Como ler esta prova";
const NOTE_VERBATIM =
  "Citações, fórmulas e valores são exibidos como a engine contabench os emitiu, sem arredondamento: " +
  "as casas decimais de cada valor são as da engine. A interface não soma, não arredonda e não recalcula.";
const NOTE_LINKS_INFERRED =
  "Os vínculos entre passos são inferidos pela interface quando um valor de entrada é idêntico a uma " +
  "saída anterior; a engine emite a ordem, não as arestas. Valores iguais podem coincidir sem que um " +
  "passo dependa do outro.";
const NOTE_NO_LINKS = "A engine emite a ordem dos passos, não arestas entre eles.";
const NOTE_STEP_LABELS =
  "A engine rotula a cobertura por linha. A associação de um rótulo a cada passo é feita pela interface, " +
  "pela regra citada; passos sem associação aparecem sem rótulo.";

const TONE_CLASS: Record<CoverageBadge["tone"], string> = {
  verified: styles.toneVerified,
  own_model: styles.toneOwnModel,
  statutory: styles.toneStatutory,
  estimated: styles.toneEstimated,
  neutral: styles.toneNeutral,
};

function Badge({ badge }: { badge: CoverageBadge }) {
  return (
    <span className={`${styles.badge} ${TONE_CLASS[badge.tone]}`}>
      <span className={styles.srOnly}>{COVERAGE_FIELD_LABEL[badge.field]}: </span>
      {badge.label}
    </span>
  );
}

function ValueTable({
  caption,
  entries,
  links,
  onJump,
  emptyText,
}: {
  caption: string;
  entries: ValueEntry[];
  links?: InferredLink[];
  onJump?: (index: number) => void;
  emptyText: string;
}) {
  if (entries.length === 0) return <p className={styles.muted}>{emptyText}</p>;
  return (
    <table className={styles.values}>
      <caption className={styles.srOnly}>{caption}</caption>
      <tbody>
        {entries.map((entry, i) => {
          const link = links?.find((l) => l.inputKey === entry.key);
          return (
            <tr key={entry.key ?? `v${i}`}>
              <th scope="row">{entry.key ?? "valor"}</th>
              <td data-kind={entry.kind}>
                <span className={styles.value}>{entry.text}</span>
                {link && onJump ? (
                  <button
                    type="button"
                    className={styles.linkChip}
                    onClick={() => onJump(link.from)}
                    aria-label={`Valor igual à saída do passo ${link.from + 1}; ir para o passo ${link.from + 1}`}
                  >
                    ← passo {link.from + 1}
                  </button>
                ) : null}
              </td>
            </tr>
          );
        })}
      </tbody>
    </table>
  );
}

function StepDetail({
  node,
  nodes,
  total,
  headingLevel,
  onJump,
}: {
  node: ProofNode;
  nodes: ProofNode[];
  total: number;
  headingLevel: number;
  onJump: (index: number) => void;
}) {
  const H = `h${Math.min(headingLevel, 6)}` as "h3";
  const { step } = node;
  return (
    <div className={styles.detail}>
      <header className={styles.detailHeader}>
        <p className={styles.stepPosition}>
          Passo {node.index + 1} de {total} · {SCOPE_LABEL[node.scope]}
        </p>
        <H className={styles.ruleId}>{step.rule_id}</H>
        {node.badges.length > 0 ? (
          <ul className={styles.badges} aria-label="Rótulos de cobertura aplicáveis a este passo">
            {node.badges.map((b) => (
              <li key={b.field}>
                <Badge badge={b} />
              </li>
            ))}
          </ul>
        ) : (
          <p className={styles.muted}>
            {node.scope === "outside_receipt"
              ? "Este passo trata de crédito; a nota de escopo da linha informa que créditos não são cobertos pela conferência da Receita."
              : "Sem rótulo de cobertura específico para este passo; valem os rótulos e a nota de escopo da linha."}
          </p>
        )}
      </header>

      <dl className={styles.fields}>
        <div>
          <dt>Citação</dt>
          <dd className={styles.citation}>{step.citation}</dd>
        </div>
        <div>
          <dt>Fórmula (texto da engine)</dt>
          <dd>
            <code className={styles.formula}>{step.formula}</code>
          </dd>
        </div>
      </dl>

      <div className={styles.io}>
        <section aria-label={`Entradas do passo ${node.index + 1}`}>
          <p className={styles.ioTitle}>Entradas</p>
          <ValueTable
            caption={`Entradas do passo ${node.index + 1}`}
            entries={node.inputs}
            links={node.dependsOn}
            onJump={onJump}
            emptyText="A engine não registrou entradas neste passo."
          />
        </section>
        <section aria-label={`Saída do passo ${node.index + 1}`}>
          <p className={styles.ioTitle}>Saída</p>
          <ValueTable
            caption={`Saída do passo ${node.index + 1}`}
            entries={node.outputs}
            emptyText="A engine não registrou saída neste passo."
          />
        </section>
      </div>

      <section className={styles.deps} aria-label={`Vínculos do passo ${node.index + 1}`}>
        <p className={styles.ioTitle}>Ordem e vínculos</p>
        {node.dependsOn.length === 0 && node.feeds.length === 0 ? (
          <p className={styles.muted}>
            Nenhum valor deste passo coincide com a saída ou a entrada de outro passo. A posição {node.index + 1} é
            a ordem em que a engine o emitiu.
          </p>
        ) : (
          <ul className={styles.depList}>
            {node.dependsOn.map((l) => (
              <li key={`in-${l.from}-${l.inputKey}`}>
                <span>
                  Usa <code>{l.inputKey}</code> = <code>{l.value}</code>, igual à saída do{" "}
                </span>
                <button type="button" className={styles.jump} onClick={() => onJump(l.from)}>
                  passo {l.from + 1} ({nodes[l.from].step.rule_id})
                </button>
              </li>
            ))}
            {node.feeds.map((l) => (
              <li key={`out-${l.to}-${l.inputKey}`}>
                <span>
                  Saída{l.outputKey ? <> <code>{l.outputKey}</code></> : null} = <code>{l.value}</code> reaparece como{" "}
                  <code>{l.inputKey}</code> no{" "}
                </span>
                <button type="button" className={styles.jump} onClick={() => onJump(l.to)}>
                  passo {l.to + 1} ({nodes[l.to].step.rule_id})
                </button>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}

export function ProofDagExplorer({
  steps,
  coverage,
  title = "Prova do cálculo",
  contextLabel,
  headingLevel = 2,
  initialStep = 0,
  defaultExpandAll = false,
  className,
}: ProofDagExplorerProps) {
  const uid = useId();
  const graph = useMemo(() => buildProofGraph(steps, coverage), [steps, coverage]);
  const { nodes } = graph;
  const badges = useMemo(() => rowBadges(coverage), [coverage]);
  // Driven by the row's own coverage label, never by the year or by a rule id.
  const usesEstimatedRates = badges.some(
    (b) => b.field === "post_2026_reference_rates" && b.tone === "estimated",
  );

  const clamp = useCallback(
    (i: number) => Math.min(Math.max(0, Number.isFinite(i) ? Math.trunc(i) : 0), Math.max(0, nodes.length - 1)),
    [nodes.length],
  );
  const [selected, setSelected] = useState(() => clamp(initialStep));
  const [expandAll, setExpandAll] = useState(defaultExpandAll);
  const [copyStatus, setCopyStatus] = useState("");
  const itemRefs = useRef<(HTMLButtonElement | null)[]>([]);
  const panelRef = useRef<HTMLDivElement | null>(null);

  // A new row (different steps) may be shorter than the previous one.
  useEffect(() => {
    setSelected((s) => clamp(s));
    setCopyStatus("");
  }, [clamp, steps]);

  const current = nodes[clamp(selected)];
  const H = `h${headingLevel}` as "h2";
  const titleId = `${uid}-title`;
  const panelId = `${uid}-panel`;
  const stepDomId = (i: number) => `${uid}-${nodes[i].domId}`;

  const select = useCallback(
    (i: number, focus: "item" | "panel" | "none" = "none") => {
      const next = clamp(i);
      setSelected(next);
      if (focus === "item") itemRefs.current[next]?.focus();
      if (focus === "panel") {
        // wait for the panel to render the new step before moving focus
        requestAnimationFrame(() => {
          const target = expandAll
            ? document.getElementById(`${uid}-${nodes[next].domId}`)
            : panelRef.current;
          target?.focus();
          target?.scrollIntoView({ block: "nearest" });
        });
      }
    },
    [clamp, expandAll, nodes, uid],
  );

  const onItemKeyDown = (event: KeyboardEvent<HTMLButtonElement>, i: number) => {
    const last = nodes.length - 1;
    let next: number | null = null;
    if (event.key === "ArrowDown") next = Math.min(i + 1, last);
    else if (event.key === "ArrowUp") next = Math.max(i - 1, 0);
    else if (event.key === "Home") next = 0;
    else if (event.key === "End") next = last;
    if (next === null) return;
    event.preventDefault();
    select(next, "item");
  };

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(graphToText(graph));
      setCopyStatus("Prova copiada.");
    } catch {
      setCopyStatus("Não foi possível copiar neste navegador.");
    }
  };

  return (
    <section
      className={[styles.root, className].filter(Boolean).join(" ")}
      aria-labelledby={titleId}
      data-testid="proof-dag"
      data-proof-steps={nodes.length}
      data-proof-estimated-rates={usesEstimatedRates ? "true" : "false"}
    >
      <header className={styles.header}>
        <div className={styles.titleRow}>
          <H id={titleId} className={styles.title}>
            {title}
          </H>
          {contextLabel ? <p className={styles.context}>{contextLabel}</p> : null}
        </div>
        {badges.length > 0 ? (
          <dl className={styles.coverage} aria-label="Cobertura desta linha">
            {badges.map((b) => (
              <div key={b.field} className={styles.coverageItem}>
                <dt>{COVERAGE_FIELD_LABEL[b.field]}</dt>
                <dd>
                  <span className={`${styles.badge} ${TONE_CLASS[b.tone]}`}>{b.label}</span>
                </dd>
              </div>
            ))}
          </dl>
        ) : (
          <p className={styles.muted}>Rótulos de cobertura não informados para esta linha.</p>
        )}
        {coverage?.scope_note ? (
          <p className={styles.scopeNote}>
            <strong>Escopo: </strong>
            {coverage.scope_note}
          </p>
        ) : null}
        {usesEstimatedRates ? (
          <p className={styles.estimateNote} role="note" data-testid="proof-estimate-note">
            {ESTIMATED_RATES_NOTE}
          </p>
        ) : null}
      </header>

      {nodes.length === 0 ? (
        <p className={styles.empty} role="status">
          A engine não emitiu passos de prova para esta linha.
        </p>
      ) : (
        <>
          <div className={styles.toolbar}>
            <p className={styles.count}>
              {nodes.length} {nodes.length === 1 ? "passo" : "passos"}, na ordem emitida pela engine
              {graph.links.length > 0
                ? ` · ${graph.links.length} ${graph.links.length === 1 ? "vínculo de valor" : "vínculos de valor"}`
                : ""}
            </p>
            <div className={styles.actions}>
              <button
                type="button"
                className={styles.action}
                aria-pressed={expandAll}
                onClick={() => setExpandAll((v) => !v)}
              >
                {expandAll ? "Ver um passo por vez" : "Expandir todos"}
              </button>
              <button type="button" className={styles.action} onClick={copy}>
                Copiar prova
              </button>
              <span className={styles.srOnly} role="status" aria-live="polite">
                {copyStatus}
              </span>
            </div>
          </div>
          {copyStatus ? (
            <p className={styles.copyStatus} aria-hidden="true">
              {copyStatus}
            </p>
          ) : null}

          <div className={styles.body}>
            <nav className={styles.nav} aria-label="Passos da prova">
              <ol className={styles.steps}>
                {nodes.map((node) => {
                  const active = node.index === current.index;
                  return (
                    <li key={node.domId} className={styles.stepItem}>
                      <button
                        type="button"
                        ref={(el) => {
                          itemRefs.current[node.index] = el;
                        }}
                        className={styles.stepButton}
                        aria-current={active ? "step" : undefined}
                        aria-controls={expandAll ? stepDomId(node.index) : panelId}
                        onClick={() => select(node.index, expandAll ? "panel" : "none")}
                        onKeyDown={(e) => onItemKeyDown(e, node.index)}
                      >
                        <span className={styles.stepIndex} aria-hidden="true">
                          {String(node.index + 1).padStart(2, "0")}
                        </span>
                        <span className={styles.stepText}>
                          <span className={styles.srOnly}>Passo {node.index + 1}: </span>
                          <span className={styles.stepRule}>{node.step.rule_id}</span>
                          <span className={styles.stepCitation}>{node.step.citation}</span>
                          <span className={styles.stepMeta}>
                            <span className={styles.scopeTag} data-scope={node.scope}>
                              {SCOPE_LABEL[node.scope]}
                            </span>
                            {node.dependsOn.length > 0 ? (
                              <span className={styles.depTag}>
                                usa {[...new Set(node.dependsOn.map((l) => l.from + 1))]
                                  .map((n) => `passo ${n}`)
                                  .join(", ")}
                              </span>
                            ) : null}
                          </span>
                        </span>
                      </button>
                    </li>
                  );
                })}
              </ol>
            </nav>

            {expandAll ? (
              <div className={styles.panelStack}>
                {nodes.map((node) => (
                  <article
                    key={node.domId}
                    id={stepDomId(node.index)}
                    tabIndex={-1}
                    className={styles.panel}
                    data-active={node.index === current.index ? "true" : undefined}
                    aria-label={`Passo ${node.index + 1}: ${node.step.rule_id}`}
                  >
                    <StepDetail
                      node={node}
                      nodes={nodes}
                      total={nodes.length}
                      headingLevel={headingLevel + 1}
                      onJump={(i) => select(i, "panel")}
                    />
                  </article>
                ))}
              </div>
            ) : (
              <div
                id={panelId}
                ref={panelRef}
                tabIndex={-1}
                role="region"
                aria-label={`Detalhe do passo ${current.index + 1}: ${current.step.rule_id}`}
                className={styles.panel}
              >
                <StepDetail
                  node={current}
                  nodes={nodes}
                  total={nodes.length}
                  headingLevel={headingLevel + 1}
                  onJump={(i) => select(i, "panel")}
                />
                <div className={styles.pager}>
                  <button
                    type="button"
                    className={styles.action}
                    disabled={current.index === 0}
                    onClick={() => select(current.index - 1)}
                  >
                    ← Passo anterior
                  </button>
                  <button
                    type="button"
                    className={styles.action}
                    disabled={current.index === nodes.length - 1}
                    onClick={() => select(current.index + 1)}
                  >
                    Próximo passo →
                  </button>
                </div>
              </div>
            )}
          </div>

          <div className={styles.readingNotes} role="note" aria-label={NOTES_TITLE} data-testid="proof-reading-notes">
            <p className={styles.notesTitle}>{NOTES_TITLE}</p>
            <ul className={styles.noteList}>
              <li>{NOTE_VERBATIM}</li>
              <li>{graph.links.length > 0 ? NOTE_LINKS_INFERRED : NOTE_NO_LINKS}</li>
              {coverage ? <li>{NOTE_STEP_LABELS}</li> : null}
              {graph.rejected > 0 ? (
                <li>
                  {graph.rejected}{" "}
                  {graph.rejected === 1
                    ? "item fora do formato esperado foi omitido"
                    : "itens fora do formato esperado foram omitidos"}
                  , sem tentativa de reparo.
                </li>
              ) : null}
            </ul>
          </div>
        </>
      )}
    </section>
  );
}

export default ProofDagExplorer;
