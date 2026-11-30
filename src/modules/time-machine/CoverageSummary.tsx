/** @jsxRuntime automatic @jsxImportSource react */
import type { Preset, PresetRow } from "@/lib/types";
import { formatCentavos, formatRate } from "./money";
import { proofGaps } from "./selectors";
import styles from "./TimeMachine.module.css";

type CoverageSummaryProps = {
  preset: Preset;
  row: PresetRow;
};

const COVERAGE_LABELS: ReadonlyArray<
  [key: "cbs_ibs_is_arithmetic" | "legacy_tax_arithmetic" | "post_2026_reference_rates", label: string]
> = [
  ["cbs_ibs_is_arithmetic", "CBS, IBS e Seletivo"],
  ["legacy_tax_arithmetic", "Tributos legados"],
  ["post_2026_reference_rates", "Alíquotas de referência"],
];

/**
 * How far the selected row was checked: the coverage labels and scope note the
 * engine attached to it, plus the gaps this screen can read off the row itself.
 * Sits directly under the values so nobody reads an amount without its limits.
 */
export function CoverageSummary({ preset, row }: CoverageSummaryProps) {
  const labels = COVERAGE_LABELS.filter(([key]) => Boolean(row.coverage?.[key]));
  const { unprovenLegacyCents, componentGapCents } = proofGaps(preset, row);
  const hasLegacyGap = unprovenLegacyCents !== null && unprovenLegacyCents !== 0;
  const hasComponentGap = componentGapCents !== null && componentGapCents !== 0;
  const ipiRaw = typeof preset.facts.legacy_ipi_rate === "string" ? preset.facts.legacy_ipi_rate : null;
  const ipiRate = ipiRaw !== null && Number(ipiRaw) !== 0 ? formatRate(ipiRaw) : null;

  if (labels.length === 0 && !row.coverage?.scope_note && !hasLegacyGap && !hasComponentGap) return null;

  return (
    <div className={styles.block}>
      <h4 className={styles.subTitle}>Cobertura da conferência em {row.year}</h4>
      {labels.length > 0 && (
        <dl className={styles.coverageList}>
          {labels.map(([key, label]) => (
            <div key={key} className={styles.coverageRow}>
              <dt className={styles.coverageKey}>{label}</dt>
              <dd className={styles.coverageValue}>{row.coverage[key]}</dd>
            </div>
          ))}
        </dl>
      )}
      {row.coverage?.scope_note && <p className={styles.scopeNote}>{row.coverage.scope_note}</p>}
      {(hasLegacyGap || hasComponentGap) && (
        <div className={`${styles.note} ${styles.noteCaution}`} role="note">
          {hasLegacyGap && (
            <p>
              <strong>Lacuna de prova legada.</strong> {formatCentavos(unprovenLegacyCents)} do total legado não
              têm passo próprio na prova desta linha.
              {ipiRate && ` A operação informa IPI de ${ipiRate} e a prova não registra passo de IPI.`} O valor vem do
              motor; essa parcela não está citada.
            </p>
          )}
          {hasComponentGap && (
            <p>
              <strong>Soma dos campos.</strong> Valor líquido mais total destacado difere do total da nota em{" "}
              {formatCentavos(Math.abs(componentGapCents))} nesta linha. A tela mostra cada campo como o motor o emitiu
              e não refaz a soma.
            </p>
          )}
        </div>
      )}
    </div>
  );
}
