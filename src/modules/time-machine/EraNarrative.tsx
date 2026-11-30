/** @jsxRuntime automatic @jsxImportSource react */
import type { PresetRow } from "@/lib/types";
import { eraHighlights, eraInfoOf, rowCitations } from "./eras";
import styles from "./TimeMachine.module.css";

type EraNarrativeProps = {
  row: PresetRow;
};

/** What the engine applies in the selected year, with the citations it attached to the row. */
export function EraNarrative({ row }: EraNarrativeProps) {
  const era = eraInfoOf(row.answer.regime_era);
  const highlights = eraHighlights(row);
  const citations = rowCitations(row);

  return (
    <section className={`${styles.panel} ${styles[`era_${era.key}`]}`} aria-labelledby={`tm-era-${row.year}`}>
      <div className={styles.panelHeader}>
        <div className={styles.panelHeading}>
          <span className={styles.eraChip}>
            {era.label}
            {era.span ? ` · ${era.span}` : ""}
          </span>
          <h3 id={`tm-era-${row.year}`} className={styles.sectionTitle}>
            {era.title}
          </h3>
        </div>
      </div>
      <p className={styles.narrativeBody}>{era.body}</p>

      {highlights.length > 0 && (
        <ul className={styles.highlights}>
          {highlights.map((highlight) => (
            <li key={highlight.ruleId}>{highlight.text}</li>
          ))}
        </ul>
      )}

      {citations.length > 0 && (
        <div className={styles.block}>
          <h4 className={styles.subTitle}>Base legal citada pelo motor em {row.year}</h4>
          <ul className={styles.citations}>
            {citations.map((item) => (
              <li key={item.ruleId} className={styles.citation}>
                {item.citation}
                <span className={styles.ruleId}>{item.ruleId}</span>
              </li>
            ))}
          </ul>
        </div>
      )}

      <p className={styles.scopeNote}>
        Resumo das regras que o motor aplica nesta linha. Não substitui a leitura da legislação citada.
      </p>
    </section>
  );
}
