/** @jsxRuntime automatic @jsxImportSource react */
import type { PresetRow } from "@/lib/types";
import { COMPOSITION_LABELS } from "./labels";
import { formatCentavos } from "./money";
import { composition } from "./selectors";
import styles from "./TimeMachine.module.css";

type CompositionBarProps = {
  row: PresetRow;
  /** Scale the bar against this total (centavos) so rows of different years are comparable. */
  scaleCents?: number;
  /** Compact, decorative variant for table rows; the amounts are already in the row's cells. */
  mini?: boolean;
};

/** Stacked bar of the highlighted tax: legacy taxes, CBS, IBS and Imposto Seletivo. */
export function CompositionBar({ row, scaleCents, mini = false }: CompositionBarProps) {
  const slices = composition(row);
  const total = slices.reduce((sum, slice) => sum + slice.cents, 0);
  const scale = scaleCents && scaleCents > 0 ? Math.min(1, total / scaleCents) : 1;

  const bar = (
    <div className={mini ? `${styles.bar} ${styles.barMini}` : styles.bar} aria-hidden="true">
      {slices
        .filter((slice) => slice.cents > 0)
        .map((slice) => (
          <span
            key={slice.field}
            className={`${styles.barSegment} ${styles[`seg_${slice.field}`]}`}
            style={{ width: `${(slice.share * scale * 100).toFixed(3)}%` }}
          />
        ))}
    </div>
  );

  if (mini) return bar;

  if (slices.length === 0) {
    return <p className={styles.empty}>Nenhum tributo destacado nesta operação.</p>;
  }

  return (
    <div className={styles.composition}>
      <p className={styles.sectionLabel}>Composição do total destacado</p>
      {bar}
      <ul className={styles.legend}>
        {slices.map((slice) => (
          <li key={slice.field} className={styles.legendItem}>
            <span className={`${styles.legendSwatch} ${styles[`seg_${slice.field}`]}`} aria-hidden="true" />
            <span className={styles.legendLabel}>{COMPOSITION_LABELS[slice.field]}</span>
            <span className={styles.legendValue}>{formatCentavos(slice.cents)}</span>
          </li>
        ))}
      </ul>
    </div>
  );
}
