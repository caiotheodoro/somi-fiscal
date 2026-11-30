/** @jsxRuntime automatic @jsxImportSource react */
"use client";

import { useCallback, useEffect, useId, useMemo, useState, type ReactNode } from "react";
import { presetsData } from "../../lib/data";
import type { Preset, PresetRow, PresetsData } from "@/lib/types";
import { ComparisonTable } from "./ComparisonTable";
import { CompositionBar } from "./CompositionBar";
import { buildPresetCsv, csvFilename, downloadCsv } from "./csv";
import { EraNarrative } from "./EraNarrative";
import { eraInfoOf } from "./eras";
import { formatBrl, formatCentavos, formatRate, formatRelativeChange, fromCentavos, toCentavos } from "./money";
import { PresetPicker } from "./PresetPicker";
import { ProofPanel } from "./ProofPanel";
import {
  amountDelta,
  cashDiffersFromHighlighted,
  clampYear,
  findPreset,
  findRow,
  usesEstimatedRates,
  yearsOf,
  type AmountField,
  type TimeMachineSelection,
} from "./selectors";
import styles from "./TimeMachine.module.css";
import { YearScrubber } from "./YearScrubber";


const PROVEN_LEGACY_RULES = new Set(["LC87_ART13_ICMS_POR_DENTRO", "LEI10637_10833_PIS_COFINS_NC"]);

function centsSum(values: Array<number | null>): number | null {
  let total = 0;
  for (const value of values) {
    if (value === null) return null;
    total += value;
  }
  return total;
}

function ProofCoverageNotes({ preset, row }: { preset: Preset; row: PresetRow }) {
  const legacy = toCentavos(row.answer.legacy_tax_brl);
  const proven = centsSum(row.proof_dag.filter((step) => PROVEN_LEGACY_RULES.has(step.rule_id)).map((step) => toCentavos(typeof step.output === "string" ? step.output : String(step.output))));
  const unprovenLegacy = legacy !== null && proven !== null ? legacy - proven : null;
  const net = toCentavos(typeof preset.facts.net_price_ex_tax_brl === "string" ? preset.facts.net_price_ex_tax_brl : null);
  const highlighted = toCentavos(row.answer.highlighted_tax_brl);
  const total = toCentavos(row.answer.total_invoice_brl);
  const componentGap = net !== null && highlighted !== null && total !== null ? net + highlighted - total : null;
  if ((unprovenLegacy === null || unprovenLegacy === 0) && (componentGap === null || componentGap === 0)) return null;
  return (
    <div className={styles.safeNote} role="note">
      {unprovenLegacy !== null && unprovenLegacy !== 0 && (
        <p>
          Lacuna de prova legada: {formatBrl(fromCentavos(unprovenLegacy))} do total legado não têm nó específico no DAG desta linha
          (principalmente IPI). O valor vem do motor, mas essa parcela não deve ser apresentada como totalmente citada.
        </p>
      )}
      {componentGap !== null && componentGap !== 0 && (
        <p>
          Nota de arredondamento do motor: preço líquido + tributo destacado difere do total da nota em {formatBrl(fromCentavos(componentGap))}.
          A interface exibe o campo do motor; não recompute a soma das colunas.
        </p>
      )}
    </div>
  );
}

/** Everything a host-provided proof view needs to render the selected row. */
export type ProofSlotContext = {
  preset: Preset;
  row: PresetRow;
  /** Row of the comparison year, when it exists for this preset. */
  baselineRow: PresetRow | undefined;
  data: PresetsData;
};

export type TimeMachineProps = {
  /** Generated presets artifact. Defaults to `presetsData` from `@/lib/data`. */
  data?: PresetsData;
  initialPresetId?: string;
  initialYear?: number;
  /** Year the deltas compare against. Defaults to the first year of the preset. */
  initialBaselineYear?: number;
  /**
   * Integration point for the proof-DAG module: return a custom proof view for
   * the selected row. When omitted, the built-in `ProofPanel` is rendered.
   */
  renderProof?: (context: ProofSlotContext) => ReactNode;
  /** Called after the preset, year or comparison year changes. */
  onSelectionChange?: (selection: TimeMachineSelection) => void;
  /** Hide the built-in heading when the host page already provides one. */
  hideHeader?: boolean;
  className?: string;
};

const STAT_FIELDS: ReadonlyArray<[field: AmountField, label: string]> = [
  ["highlighted_tax_brl", "Total destacado na nota"],
  ["net_cash_payable_brl", "Débito bruto (sem créditos)"],
  ["total_invoice_brl", "Total da nota"],
];

type ExportStatus = "idle" | "done" | "failed";

export function TimeMachine({
  data = presetsData,
  initialPresetId,
  initialYear,
  initialBaselineYear,
  renderProof,
  onSelectionChange,
  hideHeader = false,
  className,
}: TimeMachineProps) {
  const groupId = useId();
  const [presetId, setPresetId] = useState(() => findPreset(data, initialPresetId)?.id ?? "");
  const [requestedYear, setRequestedYear] = useState<number | undefined>(initialYear);
  const [requestedBaseline, setRequestedBaseline] = useState<number | undefined>(initialBaselineYear);
  const [exportStatus, setExportStatus] = useState<ExportStatus>("idle");

  const preset = findPreset(data, presetId);
  const years = useMemo(() => yearsOf(data, preset), [data, preset]);
  // Selections are clamped on read, so switching presets can never leave a year that does not exist.
  const year = clampYear(years, requestedYear);
  const baselineYear = clampYear(years, requestedBaseline ?? years[0]);
  const row = findRow(preset, year);
  const baselineRow = findRow(preset, baselineYear);

  const activePresetId = preset?.id;
  useEffect(() => {
    if (activePresetId === undefined || year === undefined || baselineYear === undefined) return;
    onSelectionChange?.({ presetId: activePresetId, year, baselineYear });
    // The callback identity is deliberately not a dependency: only a real selection change should notify.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [activePresetId, year, baselineYear]);

  const selectPreset = useCallback((id: string) => {
    setPresetId(id);
    setExportStatus("idle");
  }, []);

  const exportCsv = useCallback(() => {
    if (!preset) return;
    const ok = downloadCsv(csvFilename(preset), buildPresetCsv(preset, data));
    setExportStatus(ok ? "done" : "failed");
  }, [preset, data]);

  const rootClass = className ? `${styles.root} ${className}` : styles.root;

  if (!preset || !row || year === undefined || baselineYear === undefined) {
    return (
      <section className={rootClass}>
        <p className={styles.empty} role="status">
          Os presets gerados pelo motor não puderam ser carregados. Recarregue a página para tentar de novo.
        </p>
      </section>
    );
  }

  const era = eraInfoOf(row.answer.regime_era);
  const schedule = data.rate_schedule ?? {};
  const referenceRates = [
    ["CBS", formatRate(schedule.cbs_reference_rate)],
    ["IBS estadual", formatRate(schedule.ibs_uf_reference_rate)],
    ["IBS municipal", formatRate(schedule.ibs_mun_reference_rate)],
  ].filter((entry): entry is [string, string] => entry[1] !== null);

  return (
    <section className={rootClass} aria-labelledby={hideHeader ? undefined : `${groupId}-title`}>
      {!hideHeader && (
        <header className={styles.header}>
          <div>
            <h2 id={`${groupId}-title`} className={styles.title}>
              Máquina do tempo fiscal: 2025 a 2033
            </h2>
            <p className={styles.lede}>
              Escolha uma operação e percorra os anos da transição. Cada valor vem do motor de cálculo, com a base
              legal e a prova disponível do cálculo, com lacunas de cobertura explícitas.
            </p>
          </div>
        </header>
      )}

      <PresetPicker presets={data.presets} selectedId={preset.id} onSelect={selectPreset} name={`${groupId}-preset`} />

      <YearScrubber preset={preset} selectedYear={year} onSelect={setRequestedYear} name={`${groupId}-year`} />

      <div className={styles.focus}>
        <section className={`${styles.panel} ${styles[`era_${era.key}`]}`} aria-labelledby={`${groupId}-summary`}>
          <div className={styles.panelHeader}>
            <h3 id={`${groupId}-summary`} className={styles.sectionTitle}>
              {preset.label} em {year}
            </h3>
            <label className={styles.baselineControl}>
              Comparar com
              <select
                className={styles.select}
                value={baselineYear}
                onChange={(event) => setRequestedBaseline(Number(event.target.value))}
              >
                {years.map((option) => (
                  <option key={option} value={option}>
                    {option}
                  </option>
                ))}
              </select>
            </label>
          </div>

          <dl className={styles.stats} aria-live="polite">
            {STAT_FIELDS.map(([field, label]) => {
              const delta = baselineRow && year !== baselineYear ? amountDelta(row, baselineRow, field) : null;
              const relative = delta ? formatRelativeChange(delta.deltaCents, delta.baselineCents) : null;
              return (
                <div key={field} className={styles.stat}>
                  <dt className={styles.statLabel}>{label}</dt>
                  <dd className={styles.statValue}>{formatBrl(row.answer[field])}</dd>
                  <dd className={styles.statDelta}>
                    {delta
                      ? `${formatCentavos(delta.deltaCents, { signed: true })}${relative ? ` (${relative})` : ""} vs ${baselineYear}`
                      : `Ano de comparação`}
                  </dd>
                </div>
              );
            })}
          </dl>

          <CompositionBar row={row} />

          {cashDiffersFromHighlighted(row) && (
            <p className={styles.note}>
              Neste ano o débito bruto sem créditos ({formatBrl(row.answer.net_cash_payable_brl)}) é diferente do total destacado
              na nota ({formatBrl(row.answer.highlighted_tax_brl)}). A prova do cálculo abaixo mostra o motivo.
            </p>
          )}

          {usesEstimatedRates(row) && (
            <p className={`${styles.note} ${styles.noteEstimate}`}>
              <strong>Alíquotas de referência estimadas.</strong> O cálculo de {year} usa uma estimativa de referência do motor
              {referenceRates.length > 0 &&
                ` (${referenceRates.map(([name, rate]) => `${name} ${rate}`).join(", ")})`}
              , não alíquotas definitivas. Os valores mudam se as alíquotas fixadas forem outras.
              {typeof schedule.schedule_id === "string" && (
                <span className={styles.ruleId}>Cenário: {schedule.schedule_id}</span>
              )}
            </p>
          )}
        </section>

        <EraNarrative row={row} />
      </div>

      <section aria-labelledby={`${groupId}-table`}>
        <div className={styles.tableHeader}>
          <h3 id={`${groupId}-table`} className={styles.sectionTitle}>
            Comparação ano a ano
          </h3>
          <div>
            <button type="button" className={`${styles.button} ${styles.buttonPrimary}`} onClick={exportCsv}>
              Exportar CSV
            </button>
          </div>
        </div>
        <ComparisonTable
          preset={preset}
          selectedYear={year}
          baselineYear={baselineYear}
          onSelectYear={setRequestedYear}
        />
        <p className={styles.exportStatus} role="status">
          {exportStatus === "done" && `Arquivo ${csvFilename(preset)} gerado.`}
          {exportStatus === "failed" && "Não foi possível gerar o arquivo neste navegador. Tente novamente."}
        </p>
        <p className={styles.tableFoot}>
          “Legados” soma ICMS ou ISS, PIS/COFINS e IPI. A data-base de cada ano aparece na prova do cálculo.
        </p>
      </section>

      <ProofCoverageNotes preset={preset} row={row} />
      {renderProof ? renderProof({ preset, row, baselineRow, data }) : <ProofPanel row={row} engine={data.engine} />}
    </section>
  );
}

export default TimeMachine;
