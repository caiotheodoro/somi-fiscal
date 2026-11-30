/** @jsxRuntime automatic @jsxImportSource react */
import type { Preset } from "@/lib/types";
import { CompositionBar } from "./CompositionBar";
import { eraInfoOf } from "./eras";
import { formatBrl, formatCentavos } from "./money";
import {
  amountDelta,
  findRow,
  maxHighlightedCents,
  visibleColumns,
  type AmountColumn,
} from "./selectors";
import styles from "./TimeMachine.module.css";

type ComparisonTableProps = {
  preset: Preset;
  selectedYear: number;
  baselineYear: number;
  onSelectYear: (year: number) => void;
};

const STRONG_FIELDS = new Set<AmountColumn["field"]>(["highlighted_tax_brl", "net_cash_payable_brl"]);

/** Year-by-year comparison of one preset. Amounts are the engine's strings, formatted for display only. */
export function ComparisonTable({ preset, selectedYear, baselineYear, onSelectYear }: ComparisonTableProps) {
  const baseline = findRow(preset, baselineYear);
  const columns = visibleColumns(preset);
  const scale = maxHighlightedCents(preset);

  return (
    <>
    <div className={styles.tableScroll} role="region" aria-label="Tabela comparativa por ano" tabIndex={0}>
      <table className={styles.table}>
        <caption className={styles.srOnly}>
          {preset.label}: valores do motor por ano. Selecione um ano para ver as regras aplicadas e a prova do cálculo.
        </caption>
        <thead>
          <tr>
            <th scope="col" className={styles.alignLeft}>
              Ano
            </th>
            <th scope="col" className={styles.alignLeft}>
              Era
            </th>
            {columns.map((column) => (
              <th key={column.field} scope="col" title={column.hint}>
                {column.label}
              </th>
            ))}
            <th scope="col" title="Diferença do valor a recolher calculado pelo motor em relação ao ano de comparação">
              Débito vs {baselineYear}
            </th>
            <th scope="col" className={styles.alignLeft} aria-hidden="true">
              Composição
            </th>
          </tr>
        </thead>
        <tbody>
          {preset.rows.map((row) => {
            const era = eraInfoOf(row.answer.regime_era);
            const isSelected = row.year === selectedYear;
            const isBaseline = row.year === baselineYear;
            const delta = baseline ? amountDelta(row, baseline, "net_cash_payable_brl") : null;
            return (
              <tr
                key={row.year}
                className={isSelected ? styles.rowSelected : undefined}
                onClick={() => onSelectYear(row.year)}
              >
                <th scope="row" className={styles.alignLeft}>
                  <span className={styles.yearCell}>
                  <button
                    type="button"
                    className={styles.yearButton}
                    aria-pressed={isSelected}
                    aria-label={`Ver ${row.year}`}
                    onClick={(event) => {
                      event.stopPropagation();
                      onSelectYear(row.year);
                    }}
                  >
                    {row.year}
                  </button>
                  {isBaseline && <span className={styles.baselineTag}>base</span>}
                  </span>
                </th>
                <td className={styles.alignLeft}>
                  <span className={`${styles.eraChip} ${styles[`era_${era.key}`]}`} title={era.label}>
                    {era.short}
                  </span>
                </td>
                {columns.map((column) => (
                  <td key={column.field} className={STRONG_FIELDS.has(column.field) ? styles.cellStrong : undefined}>
                    {formatBrl(row.answer[column.field])}
                  </td>
                ))}
                <td className={styles.cellMuted}>
                  {isBaseline || !delta ? "—" : formatCentavos(delta.deltaCents, { signed: true })}
                </td>
                <td className={styles.alignLeft} aria-hidden="true">
                  <CompositionBar row={row} scaleCents={scale} mini />
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
    <p className={styles.note}>O total da nota é arredondado pelo motor em separado e pode diferir em R$ 0,01 da soma das linhas.</p>
    </>
  );
}
