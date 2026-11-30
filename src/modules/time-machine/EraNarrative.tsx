/** @jsxRuntime automatic @jsxImportSource react */
import type { PresetRow } from "@/lib/types";
import { eraHighlights, eraInfoOf, rowCitations } from "./eras";
import styles from "./TimeMachine.module.css";

type EraNarrativeProps = {
  row: PresetRow;
};

const COVERAGE_LABELS: ReadonlyArray<[key: "cbs_ibs_is_arithmetic" | "legacy_tax_arithmetic" | "post_2026_reference_rates", label: string]> = [
  ["cbs_ibs_is_arithmetic", "CBS, IBS e Seletivo"],
  ["legacy_tax_arithmetic", "Tributos legados"],
  ["post_2026_reference_rates", "Alíquotas de referência"],
];

/** What the law does in the selected year, with the citations and coverage labels the engine attached to the row. */
export function EraNarrative({ row }: EraNarrativeProps) {
  const era = eraInfoOf(row.answer.regime_era);
  const highlights = eraHighlights(row);
  const citations = rowCitations(row);

  return (
    <section className={styles.panel} aria-labelledby={`tm-era-${row.year}`}>
      <div className={styles.panelHeader}>
        <p className={styles.sectionLabel} style={{ margin: 0 }}>
          O que muda em {row.year}
        </p>
        <span className={`${styles.eraChip} ${styles[`era_${era.key}`]}`}>
          {era.label}
          {era.span ? ` · ${era.span}` : ""}
        </span>
      </div>
      <h3 id={`tm-era-${row.year}`} className={styles.sectionTitle}>
        {era.title}
      </h3>
      <p className={styles.narrativeBody}>{era.body}</p>

      {highlights.length > 0 && (
        <ul className={styles.highlights}>
          {highlights.map((highlight) => (
            <li key={highlight.ruleId}>{highlight.text}</li>
          ))}
        </ul>
      )}

      {citations.length > 0 && (
        <>
          <p className={styles.sectionLabel} style={{ margin: "18px 0 0" }}>
            Base legal aplicada
          </p>
          <ul className={styles.citations}>
            {citations.map((item) => (
              <li key={item.ruleId} className={styles.citation}>
                {item.citation}
                <span className={styles.ruleId}>{item.ruleId}</span>
              </li>
            ))}
          </ul>
        </>
      )}

      <div className={styles.coverage}>
        <p className={styles.sectionLabel} style={{ margin: 0 }}>
          Como estes valores foram conferidos
        </p>
        <ul className={styles.coverageList}>
          {COVERAGE_LABELS.map(([key, label]) =>
            row.coverage?.[key] ? (
              <li key={key} className={styles.badge}>
                <span className={styles.badgeKey}>{label}</span>
                <span className={styles.badgeValue}>{row.coverage[key]}</span>
              </li>
            ) : null,
          )}
        </ul>
        {row.coverage?.scope_note && <p className={styles.scopeNote}>{row.coverage.scope_note}</p>}
      </div>
    </section>
  );
}
