/** @jsxRuntime automatic @jsxImportSource react */
import type { Preset } from "@/lib/types";
import { eraInfoOf, type EraInfo } from "./eras";
import styles from "./TimeMachine.module.css";

type YearScrubberProps = {
  preset: Preset;
  selectedYear: number;
  onSelect: (year: number) => void;
  /** Shared `name` for the radio group. */
  name: string;
};

/** One radio per year. Native radios give arrow-key, Home and End navigation for free. */
export function YearScrubber({ preset, selectedYear, onSelect, name }: YearScrubberProps) {
  const eras: EraInfo[] = [];
  for (const row of preset.rows) {
    const era = eraInfoOf(row.answer.regime_era);
    if (!eras.some((known) => known.key === era.key)) eras.push(era);
  }

  return (
    <fieldset className={styles.fieldset}>
      <legend className={styles.sectionLabel}>2. Avance no tempo</legend>
      <div className={styles.yearTrack}>
        {preset.rows.map((row) => {
          const era = eraInfoOf(row.answer.regime_era);
          return (
            <label key={row.year} className={`${styles.yearOption} ${styles[`era_${era.key}`]}`}>
              <input
                className={styles.srOnly}
                type="radio"
                name={name}
                value={row.year}
                checked={row.year === selectedYear}
                onChange={() => onSelect(row.year)}
              />
              <span className={styles.yearNumber}>{row.year}</span>
              <span className={styles.yearEraMark} aria-hidden="true" />
              <span className={styles.srOnly}>{era.label}</span>
            </label>
          );
        })}
      </div>
      {eras.length > 1 && (
        <ul className={styles.eraLegend} aria-hidden="true">
          {eras.map((era) => (
            <li key={era.key} className={`${styles.eraLegendItem} ${styles[`era_${era.key}`]}`}>
              <span className={styles.eraSwatch} />
              {era.label}
              {era.span ? ` · ${era.span}` : ""}
            </li>
          ))}
        </ul>
      )}
    </fieldset>
  );
}
