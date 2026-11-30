"use client";

import { useEffect, useMemo, useState } from "react";
import { pct, presetsData, rateSensitivityData } from "@/lib/data";
import type { Preset, PresetRow } from "@/lib/types";
import { ProofDagExplorer } from "@/modules/proof-dag";
import { buildPresetCsv, csvFilename, downloadCsv } from "@/modules/time-machine/csv";
import { buildPresetXlsx, downloadXlsx, xlsxFilename } from "@/modules/time-machine/xlsx";
import { eraInfoOf } from "@/modules/time-machine/eras";
import { COMPOSITION_LABELS, presetFacts } from "@/modules/time-machine/labels";
import { formatBrl, formatCentavos, formatRelativeChange, toCentavos } from "@/modules/time-machine/money";
import {
  amountDelta,
  cashDiffersFromHighlighted,
  composition,
  findPreset,
  findRow,
  proofGaps,
  usesEstimatedRates,
  yearsOf,
} from "@/modules/time-machine/selectors";
import styles from "./TimelineCockpit.module.css";

const YEARS = [2025, 2026, 2027, 2028, 2029, 2030, 2031, 2032, 2033];
const SCHEDULE_OPTIONS: Array<{ id: string; tag: string }> = [
  { id: "cf_senate_24_5", tag: "Senado baixo" },
  { id: "mf_nota_tecnica_est_26_5", tag: "Base" },
  { id: "cf_senate_28_0", tag: "Senado alto" },
];

function splitPresetLabel(label: string): { title: string; subtitle: string | null } {
  const parts = label.split(/\s+[—–]\s+/);
  if (parts.length >= 2) return { title: parts[0], subtitle: parts.slice(1).join(", ") };
  return { title: label, subtitle: null };
}

function isRfbChecked(row: PresetRow): boolean {
  const raw = row.coverage?.cbs_ibs_is_arithmetic ?? "";
  return /comparad|conferid|receita/i.test(raw) && !/fora/i.test(raw);
}

function compactMoney(value: string): string {
  const cents = toCentavos(value);
  if (cents === null) return "n/d";
  const reais = cents / 100;
  if (reais === 0) return "R$ 0";
  if (Math.abs(reais) >= 1000) return `R$ ${(reais / 1000).toFixed(1).replace(".", ",")}k`;
  return `R$ ${Math.round(reais)}`;
}

export type TimelineSelectionPayload = {
  preset: Preset;
  row: PresetRow;
};

export function TimelineCockpit({
  onSelectionChange,
}: {
  onSelectionChange?: (selection: TimelineSelectionPayload) => void;
}) {
  const first = presetsData.presets[0];
  const [presetId, setPresetId] = useState(first.id);
  const [requestedYear, setRequestedYear] = useState(2027);
  const baseScheduleId = String(presetsData.rate_schedule.schedule_id);
  const [scheduleId, setScheduleId] = useState<string>(baseScheduleId);

  const activeData =
    scheduleId === baseScheduleId
      ? presetsData
      : (rateSensitivityData.schedules[scheduleId] ?? presetsData);
  const isCounterfactual = scheduleId !== baseScheduleId;

  const preset = findPreset(activeData, presetId);
  const years = useMemo(() => yearsOf(activeData, preset), [activeData, preset]);
  const year = years.includes(requestedYear) ? requestedYear : years[0];
  const row = findRow(preset, year);
  const baseline = preset ? findRow(preset, 2025) : undefined;
  const era = row ? eraInfoOf(row.answer.regime_era) : null;
  const slices = row ? composition(row) : [];
  const maxSliceTotal = Math.max(1, slices.reduce((sum, slice) => sum + slice.cents, 0));
  const facts = preset ? presetFacts(preset) : [];
  const gaps = preset && row ? proofGaps(preset, row) : null;
  const cashDiffers = row ? cashDiffersFromHighlighted(row) : false;

  useEffect(() => {
    if (preset && row) onSelectionChange?.({ preset, row });
  }, [preset, row, onSelectionChange]);

  const maxYearCents = useMemo(() => {
    if (!preset) return 1;
    return Math.max(
      1,
      ...YEARS.map((y) => Math.max(0, toCentavos(findRow(preset, y)?.answer.net_cash_payable_brl ?? "0") ?? 0)),
    );
  }, [preset]);

  const handleYearKeyDown = (event: React.KeyboardEvent<HTMLButtonElement>, currentIndex: number) => {
    let nextIndex: number | null = null;
    if (event.key === "ArrowRight") nextIndex = (currentIndex + 1) % YEARS.length;
    else if (event.key === "ArrowLeft") nextIndex = (currentIndex - 1 + YEARS.length) % YEARS.length;
    else if (event.key === "Home") nextIndex = 0;
    else if (event.key === "End") nextIndex = YEARS.length - 1;
    if (nextIndex !== null) {
      event.preventDefault();
      setRequestedYear(YEARS[nextIndex]);
      const target = document.querySelector<HTMLButtonElement>(`[data-testid="year-${YEARS[nextIndex]}"]`);
      target?.focus();
    }
  };

  if (!preset || !row || !era) return null;

  const delta =
    baseline && row.year !== baseline.year ? amountDelta(row, baseline, "net_cash_payable_brl") : null;
  const relText = delta ? formatRelativeChange(delta.deltaCents, delta.baselineCents) : null;
  const deltaText = delta
    ? `${formatCentavos(delta.deltaCents, { signed: true })}${relText ? ` (${relText})` : ""} vs 2025`
    : "Ano-base (2025)";

  const presetTitle = splitPresetLabel(preset.label);
  const rfbChecked = isRfbChecked(row);
  const estimated = usesEstimatedRates(row);
  const rfbBadgeText =
    row.coverage?.cbs_ibs_is_arithmetic || (rfbChecked ? "Método comparado com Receita" : "Fora da conferência RFB");
  const row2025 = findRow(preset, 2025);
  const row2033 = findRow(preset, 2033);
  const fullSpanDelta = row2025 && row2033 ? amountDelta(row2033, row2025, "net_cash_payable_brl") : null;
  const fullSpanRel = fullSpanDelta
    ? formatRelativeChange(fullSpanDelta.deltaCents, fullSpanDelta.baselineCents)
    : null;
  const contrastPresetId = preset.id === "servico-tecnologia" ? "industria-moveis" : "servico-tecnologia";
  const contrastPreset = findPreset(activeData, contrastPresetId);
  const contrast25 = contrastPreset ? findRow(contrastPreset, 2025) : undefined;
  const contrast33 = contrastPreset ? findRow(contrastPreset, 2033) : undefined;
  const contrastDelta = contrast25 && contrast33 ? amountDelta(contrast33, contrast25, "net_cash_payable_brl") : null;
  const contrastRel = contrastDelta
    ? formatRelativeChange(contrastDelta.deltaCents, contrastDelta.baselineCents)
    : null;

  const isZeroExport = slices.length === 0;

  return (
    <section className={styles.stage} id="simulador" aria-label="Simulador da transição tributária 2025 a 2033">
      {/* Top bar: CSV first in DOM (visually right via CSS order) + XLSX + 5 clean sector pills */}
      <div className={styles.toolbar}>
        <div className={styles.exportGroup}>
          <button
            type="button"
            data-testid="export-csv"
            className={styles.csvButton}
            onClick={() => downloadCsv(csvFilename(preset), buildPresetCsv(preset, activeData))}
          >
            Exportar CSV
          </button>
          <button
            type="button"
            data-testid="export-xlsx"
            className={styles.xlsxButton}
            title="Baixar planilha XLSX com abas Comparação e Proveniência"
            onClick={() => downloadXlsx(xlsxFilename(preset), buildPresetXlsx(preset, activeData))}
          >
            XLSX
          </button>
        </div>

        <div className={styles.sectorPills} role="group" aria-label="Escolha uma operação brasileira">
          {activeData.presets.map((option) => {
            const p25 = findRow(option, 2025);
            const p33 = findRow(option, 2033);
            const d33 = p25 && p33 ? amountDelta(p33, p25, "net_cash_payable_brl") : null;
            const r33 = d33 ? formatRelativeChange(d33.deltaCents, d33.baselineCents) : null;
            const active = option.id === preset.id;
            const parts = splitPresetLabel(option.label);
            return (
              <button
                key={option.id}
                type="button"
                data-testid={`preset-${option.id}`}
                data-preset-id={option.id}
                aria-pressed={active}
                className={active ? `${styles.pill} ${styles.pillActive}` : styles.pill}
                onClick={() => setPresetId(option.id)}
              >
                <span>{parts.title}</span>
                {r33 && <em className={styles.pillDelta}>{r33}</em>}
              </button>
            );
          })}
        </div>
      </div>

      {/* Main 2-column Ramp interactive canvas: Visual 9-year bar chart + Clean financial card */}
      <div className={styles.canvas}>
        <div className={styles.chartCard}>
          <div className={styles.chartHead}>
            <div>
              <h2 className={styles.chartTitle}>Trajetória 2025 a 2033</h2>
              <p className={styles.chartSub}>Clique em qualquer ano para inspecionar o cálculo e a prova legal.</p>
            </div>
            <span className={styles.eraChip}>{era.short}</span>
          </div>

          <div className={styles.scheduleBar} role="group" aria-label="Sensibilidade da alíquota de referência pós-2026">
            <span className={styles.scheduleLabel}>Alíquota ref. (pós-2026)</span>
            <div className={styles.schedulePills}>
              {SCHEDULE_OPTIONS.map((opt) => {
                const rawRate = rateSensitivityData.total_reference_rates[opt.id];
                const rateText = rawRate ? pct(Number(rawRate)) : opt.tag;
                const active = scheduleId === opt.id;
                return (
                  <button
                    key={opt.id}
                    type="button"
                    data-testid={`schedule-${opt.id}`}
                    aria-pressed={active}
                    className={active ? `${styles.schedBtn} ${styles.schedBtnActive}` : styles.schedBtn}
                    onClick={() => setScheduleId(opt.id)}
                  >
                    <strong>{rateText}</strong> <span>{opt.tag}</span>
                  </button>
                );
              })}
            </div>
          </div>

          <div className={styles.bars} role="tablist" aria-label="Anos da transição 2025 a 2033">
            {YEARS.map((option, idx) => {
              const optionRow = findRow(preset, option);
              const cents = Math.max(0, toCentavos(optionRow?.answer.net_cash_payable_brl ?? "0") ?? 0);
              const pctHeight = cents === 0 ? 4 : Math.max(12, Math.round((cents / maxYearCents) * 100));
              const active = option === row.year;
              return (
                <button
                  key={option}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  data-testid={`year-${option}`}
                  data-year={option}
                  className={active ? `${styles.barCol} ${styles.barColActive}` : styles.barCol}
                  onClick={() => setRequestedYear(option)}
                  onKeyDown={(event) => handleYearKeyDown(event, idx)}
                >
                  <span className={styles.barValue}>
                    {optionRow ? compactMoney(optionRow.answer.net_cash_payable_brl) : "n/d"}
                  </span>
                  <span className={styles.barTrack} aria-hidden="true">
                    <span className={styles.barFill} style={{ height: `${pctHeight}%` }} />
                  </span>
                  <span className={styles.barYear}>{option}</span>
                </button>
              );
            })}
          </div>

          <div className={styles.horizonStrip} aria-label="Resumo da transição 2025 para 2033">
            <div>
              <span>Base 2025</span>
              <strong>{row2025 ? formatBrl(row2025.answer.net_cash_payable_brl) : "n/d"}</strong>
            </div>
            <div>
              <span>Regime pleno 2033</span>
              <strong>{row2033 ? formatBrl(row2033.answer.net_cash_payable_brl) : "n/d"}</strong>
            </div>
            <div>
              <span>Choque 2025 a 2033</span>
              <strong
                className={
                  fullSpanDelta && fullSpanDelta.deltaCents > 0
                    ? styles.horizonUp
                    : fullSpanDelta && fullSpanDelta.deltaCents < 0
                      ? styles.horizonDown
                      : undefined
                }
              >
                {fullSpanRel ?? "Desonerada"}
              </strong>
            </div>
            {contrastPreset && contrastRel && (
              <button
                type="button"
                className={styles.contrastBtn}
                onClick={() => setPresetId(contrastPresetId)}
              >
                Contrastar: {splitPresetLabel(contrastPreset.label).title} ({contrastRel}) →
              </button>
            )}
          </div>

          {/* Operation parameters neatly underneath the chart */}
          <dl className={styles.factsBar} aria-label="Parâmetros da operação">
            {facts.map((fact) => (
              <div key={fact.label}>
                <dt>{fact.label}</dt>
                <dd>{fact.value}</dd>
              </div>
            ))}
          </dl>
        </div>

        {/* Right: Focused Ramp white financial summary card */}
        <article className={styles.summaryCard} data-testid="selected-row" aria-labelledby="selected-year-title">
          <div className={styles.summaryTop}>
            <div>
              <h3 id="selected-year-title">
                {presetTitle.title} ({row.year})
              </h3>
              <p className={styles.summaryMeta}>
                {era.label} · data-base {row.as_of}
              </p>
            </div>
            <span className={rfbChecked ? styles.badgeOk : styles.badgeNeutral}>{rfbBadgeText}</span>
          </div>

          <div className={styles.heroAmount}>
            <span className={styles.amountLabel}>Valor a recolher calculado pelo motor (débito bruto)</span>
            <strong>{formatBrl(row.answer.net_cash_payable_brl)}</strong>
            <span className={delta && delta.deltaCents > 0 ? styles.deltaUp : styles.deltaDown}>{deltaText}</span>
          </div>

          <div className={styles.miniGrid}>
            <div>
              <span>Total destacado</span>
              <strong>{formatBrl(row.answer.highlighted_tax_brl)}</strong>
            </div>
            <div>
              <span>Total da nota</span>
              <strong>{formatBrl(row.answer.total_invoice_brl)}</strong>
            </div>
          </div>

          <div className={styles.compBlock}>
            {isZeroExport ? (
              <p className={styles.zeroNote}>Operação desonerada: total destacado de R$ 0,00 em {row.year}.</p>
            ) : (
              <>
                <div className={styles.compBar} aria-hidden="true">
                  {slices
                    .filter((s) => s.cents > 0)
                    .map((slice) => (
                      <span
                        key={slice.field}
                        className={`${styles.slice} ${styles[`slice_${slice.field}`]}`}
                        style={{ width: `${Math.max(2, (slice.cents / maxSliceTotal) * 100)}%` }}
                      />
                    ))}
                </div>
                <ul className={styles.compLegend}>
                  {slices
                    .filter((s) => s.cents > 0)
                    .map((slice) => (
                      <li key={slice.field}>
                        <span className={`${styles.swatch} ${styles[`slice_${slice.field}`]}`} aria-hidden="true" />
                        <span>{COMPOSITION_LABELS[slice.field]}</span>
                        <strong>{formatCentavos(slice.cents)}</strong>
                      </li>
                    ))}
                </ul>
              </>
            )}
          </div>

          <p className={styles.eraNote}>
            {era.body}
            {estimated
              ? isCounterfactual
                ? " Cenário contrafactual de sensibilidade do Senado — estimativa, não alíquota fixada em lei."
                : " Alíquotas pós-2026 são estimativas do motor."
              : ""}
          </p>

          {(cashDiffers ||
            (gaps && gaps.unprovenLegacyCents !== null && gaps.unprovenLegacyCents !== 0) ||
            (gaps && gaps.componentGapCents !== null && gaps.componentGapCents !== 0)) && (
            <ul className={styles.caveatList} aria-label="Notas de auditoria">
              {cashDiffers && (
                <li>
                  <strong>Ano-teste 2026 (art. 348):</strong> destaque de {formatBrl(row.answer.highlighted_tax_brl)}, recolhimento mantido em {formatBrl(row.answer.net_cash_payable_brl)} (pela NT 2025.002-RTC VB01-10 não soma ao vNFTot real).
                </li>
              )}
              {gaps && gaps.unprovenLegacyCents !== null && gaps.unprovenLegacyCents !== 0 && (
                <li>
                  <strong>Lacuna no DAG:</strong> {formatCentavos(Math.abs(gaps.unprovenLegacyCents))} de tributo legado (IPI) sem nó individual listado.
                </li>
              )}
              {gaps && gaps.componentGapCents !== null && gaps.componentGapCents !== 0 && (
                <li>
                  <strong>Arredondamento:</strong> diferença de {formatCentavos(gaps.componentGapCents, { signed: true })} entre soma dos componentes e total da nota.
                </li>
              )}
            </ul>
          )}
        </article>
      </div>

      {/* Expandable Proof-DAG drawer cleanly docked at bottom of stage */}
      <details className={styles.proofDrawer} data-testid="proof-panel">
        <summary>
          Ver árvore de prova, fórmulas e citações legais de {row.year} ({row.proof_dag.length} passos)
        </summary>
        <div className={styles.proofBody}>
          <ProofDagExplorer
            steps={row.proof_dag}
            coverage={row.coverage}
            title="Árvore de prova citável"
            contextLabel={`${presetTitle.title} (${row.year})`}
            headingLevel={3}
          />
        </div>
      </details>
    </section>
  );
}
