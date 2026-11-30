"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { presetsData } from "@/lib/data";
import type { Preset, PresetRow } from "@/lib/types";
import { ProofDagExplorer } from "@/modules/proof-dag";
import { buildPresetCsv, csvFilename, downloadCsv } from "@/modules/time-machine/csv";
import { eraInfoOf, eraHighlights } from "@/modules/time-machine/eras";
import { COMPOSITION_LABELS, presetFacts } from "@/modules/time-machine/labels";
import { formatBrl, formatCentavos, formatRelativeChange } from "@/modules/time-machine/money";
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

/** Split legacy em-dash labels from presets.json into clean title + subtitle without altering JSON hashes. */
function splitPresetLabel(label: string): { title: string; subtitle: string | null } {
  const parts = label.split(/\s+[—–]\s+/);
  if (parts.length >= 2) return { title: parts[0], subtitle: parts.slice(1).join(", ") };
  return { title: label, subtitle: null };
}

function isRfbChecked(row: PresetRow): boolean {
  const raw = row.coverage?.cbs_ibs_is_arithmetic ?? "";
  return /comparad|conferid|receita/i.test(raw) && !/fora/i.test(raw);
}

function VoiceMark({ active }: { active: boolean }) {
  return (
    <svg
      className={active ? `${styles.voiceMark} ${styles.voiceMarkActive}` : styles.voiceMark}
      viewBox="-6 -6 131.16 113.88"
      role="img"
      aria-label="Indicador do tour guiado"
      focusable="false"
    >
      <g className={styles.voiceRing}>
        <circle cx="32.74" cy="82.93" r="8.96" />
        <circle cx="18.45" cy="58.19" r="8.96" />
        <circle cx="23.41" cy="30.06" r="8.96" />
        <circle cx="45.3" cy="11.7" r="8.96" />
        <circle cx="73.86" cy="11.7" r="8.96" />
        <circle cx="95.75" cy="30.06" r="8.96" />
        <circle cx="100.71" cy="58.19" r="8.96" />
        <circle cx="86.42" cy="82.93" r="8.96" />
      </g>
    </svg>
  );
}

function deltaSentence(row: PresetRow, baseline: PresetRow | undefined): string {
  if (!baseline || row.year === baseline.year) return "Este é o ano-base da comparação.";
  const delta = amountDelta(row, baseline, "net_cash_payable_brl");
  if (!delta) return "Diferença contra 2025 indisponível.";
  const absolute = formatCentavos(Math.abs(delta.deltaCents));
  const relative = formatRelativeChange(delta.deltaCents, delta.baselineCents);
  if (delta.deltaCents === 0) return "Mesmo valor a recolher de 2025.";
  const direction = delta.deltaCents < 0 ? "menor" : "maior";
  return `${absolute}${relative ? ` (${relative})` : ""} ${direction} que em 2025.`;
}

function coverageSentence(row: PresetRow): string {
  const rfb = isRfbChecked(row);
  if (usesEstimatedRates(row)) {
    return rfb
      ? "Alíquotas pós-2026 são estimativas do motor; aritmética CBS/IBS/IS comparada com a Receita no escopo medido e tributos legados em modelo próprio."
      : "Alíquotas pós-2026 são estimativas do motor; esta operação está fora da conferência da Receita Federal.";
  }
  if (!rfb) {
    return "Esta linha usa modelo próprio e está fora do recibo de comparação da Receita Federal.";
  }
  return "Aritmética CBS/IBS/IS comparada com a Receita no escopo medido; tributos legados e créditos ficam fora desse recibo.";
}

function voiceScript(row: PresetRow, baseline: PresetRow | undefined): string {
  const era = eraInfoOf(row.answer.regime_era);
  const amount = formatBrl(row.answer.net_cash_payable_brl);
  return `${row.year}. ${era.title}. Valor a recolher calculado pelo motor: ${amount}. ${deltaSentence(row, baseline)} ${coverageSentence(row)}`;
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
  const [tourActive, setTourActive] = useState(false);
  const [voiceCount, setVoiceCount] = useState(0);
  const [speaking, setSpeaking] = useState(false);

  const preset = findPreset(presetsData, presetId);
  const years = useMemo(() => yearsOf(presetsData, preset), [preset]);
  const year = years.includes(requestedYear) ? requestedYear : years[0];
  const row = findRow(preset, year);
  const baseline = preset ? findRow(preset, 2025) : undefined;
  const era = row ? eraInfoOf(row.answer.regime_era) : null;
  const slices = row ? composition(row) : [];
  const maxSliceTotal = Math.max(1, slices.reduce((sum, slice) => sum + slice.cents, 0));
  const facts = preset ? presetFacts(preset) : [];
  const highlights = row ? eraHighlights(row).slice(0, 2) : [];
  const script = row ? voiceScript(row, baseline) : "";
  const gaps = preset && row ? proofGaps(preset, row) : null;
  const cashDiffers = row ? cashDiffersFromHighlighted(row) : false;

  useEffect(() => {
    if (preset && row) onSelectionChange?.({ preset, row });
  }, [preset, row, onSelectionChange]);

  useEffect(() => {
    if (typeof window === "undefined" || !("speechSynthesis" in window)) return;
    const syncVoices = () => {
      setVoiceCount(window.speechSynthesis.getVoices().length);
    };
    syncVoices();
    window.speechSynthesis.addEventListener?.("voiceschanged", syncVoices);
    return () => {
      window.speechSynthesis.removeEventListener?.("voiceschanged", syncVoices);
    };
  }, []);

  const cancelVoice = useCallback(() => {
    if (typeof window !== "undefined" && "speechSynthesis" in window) window.speechSynthesis.cancel();
    setSpeaking(false);
  }, []);

  const stopTour = useCallback(() => {
    setTourActive(false);
    cancelVoice();
  }, [cancelVoice]);

  const selectYear = useCallback(
    (nextYear: number) => {
      stopTour();
      setRequestedYear(nextYear);
    },
    [stopTour],
  );

  const startTour = useCallback(() => {
    if (tourActive) {
      stopTour();
      return;
    }
    setRequestedYear(years[0] ?? 2025);
    setTourActive(true);
  }, [stopTour, tourActive, years]);

  useEffect(() => {
    if (!tourActive || !row || !preset) return undefined;
    let cancelled = false;
    let advanceTimer: number | undefined;
    let watchdogTimer: number | undefined;

    const advance = () => {
      if (cancelled) return;
      if (watchdogTimer !== undefined) window.clearTimeout(watchdogTimer);
      const index = years.indexOf(row.year);
      if (index >= years.length - 1) {
        setTourActive(false);
        setSpeaking(false);
      } else {
        setRequestedYear(years[index + 1]);
      }
    };

    const hasSpeech = typeof window !== "undefined" && "speechSynthesis" in window;
    const voices = hasSpeech ? window.speechSynthesis.getVoices() : [];
    const canSpeak = hasSpeech && voices.length > 0;

    if (canSpeak) {
      const utterance = new SpeechSynthesisUtterance(script);
      utterance.lang = "pt-BR";
      utterance.rate = 0.98;
      const ptVoice =
        voices.find((voice) => voice.lang.toLowerCase().startsWith("pt-br")) ??
        voices.find((voice) => voice.lang.toLowerCase().startsWith("pt"));
      if (ptVoice) utterance.voice = ptVoice;
      utterance.onend = () => {
        if (cancelled) return;
        setSpeaking(false);
        advanceTimer = window.setTimeout(advance, 450);
      };
      utterance.onerror = () => {
        if (cancelled) return;
        setSpeaking(false);
        advanceTimer = window.setTimeout(advance, 5200);
      };
      window.speechSynthesis.cancel();
      setSpeaking(true);
      window.speechSynthesis.speak(utterance);
      // Watchdog prevents hanging if a browser never fires onend/onerror.
      watchdogTimer = window.setTimeout(() => {
        if (cancelled) return;
        window.speechSynthesis.cancel();
        setSpeaking(false);
        advance();
      }, 18000);
    } else {
      advanceTimer = window.setTimeout(advance, 5200);
    }

    return () => {
      cancelled = true;
      if (advanceTimer !== undefined) window.clearTimeout(advanceTimer);
      if (watchdogTimer !== undefined) window.clearTimeout(watchdogTimer);
      if (hasSpeech) window.speechSynthesis.cancel();
      setSpeaking(false);
    };
  }, [tourActive, row, preset, years, script]);

  useEffect(() => () => cancelVoice(), [cancelVoice]);

  const handleYearKeyDown = (event: React.KeyboardEvent<HTMLButtonElement>, currentIndex: number) => {
    let nextIndex: number | null = null;
    if (event.key === "ArrowRight") nextIndex = (currentIndex + 1) % YEARS.length;
    else if (event.key === "ArrowLeft") nextIndex = (currentIndex - 1 + YEARS.length) % YEARS.length;
    else if (event.key === "Home") nextIndex = 0;
    else if (event.key === "End") nextIndex = YEARS.length - 1;
    if (nextIndex !== null) {
      event.preventDefault();
      selectYear(YEARS[nextIndex]);
      const target = document.querySelector<HTMLButtonElement>(`[data-testid="year-${YEARS[nextIndex]}"]`);
      target?.focus();
    }
  };

  if (!preset || !row || !era) return null;

  const delta =
    baseline && row.year !== baseline.year ? amountDelta(row, baseline, "net_cash_payable_brl") : null;
  const deltaText = delta
    ? `${formatCentavos(delta.deltaCents, { signed: true })}${formatRelativeChange(delta.deltaCents, delta.baselineCents) ? ` (${formatRelativeChange(delta.deltaCents, delta.baselineCents)})` : ""} vs 2025`
    : row.year === 2025
      ? "Ano-base (2025)"
      : "Comparação indisponível";

  const presetTitle = splitPresetLabel(preset.label);
  const rfbChecked = isRfbChecked(row);
  const estimated = usesEstimatedRates(row);
  const rfbBadgeText = row.coverage?.cbs_ibs_is_arithmetic || (rfbChecked ? "Método comparado com Receita" : "Fora da conferência RFB");
  const legacyBadgeText = row.coverage?.legacy_tax_arithmetic || "Tributos legados: modelo próprio";
  const isZeroExport = slices.length === 0;

  return (
    <section className={styles.cockpit} id="simulador" aria-labelledby="timeline-title">
      <div className={styles.frame}>
        <header className={styles.panelHead}>
          <div className={styles.panelHeadText}>
            <h2 id="timeline-title">Simulador da transição 2025 a 2033</h2>
            <p>Escolha um setor brasileiro, percorra cada ano da reforma e abra a árvore de prova por artigo de lei.</p>
          </div>
          <div className={styles.headerActions}>
            <button
              type="button"
              data-testid="export-csv"
              className={styles.secondaryButton}
              onClick={() => downloadCsv(csvFilename(preset), buildPresetCsv(preset, presetsData))}
            >
              Exportar CSV
            </button>
            <button type="button" className={styles.tourButton} onClick={startTour} aria-pressed={tourActive}>
              {tourActive ? "Parar tour guiado" : "Iniciar tour guiado"}
            </button>
          </div>
        </header>

        {/* Sector strip: all 5 Brazilian operations compared at a glance (2025 -> 2033) */}
        <div className={styles.sectorStrip} role="group" aria-label="Cinco operações sintéticas por setor">
          {presetsData.presets.map((option) => {
            const p25 = findRow(option, 2025);
            const p33 = findRow(option, 2033);
            const d33 = p25 && p33 ? amountDelta(p33, p25, "net_cash_payable_brl") : null;
            const rel33 = d33 ? formatRelativeChange(d33.deltaCents, d33.baselineCents) : null;
            const active = option.id === preset.id;
            const parts = splitPresetLabel(option.label);
            return (
              <button
                key={option.id}
                type="button"
                className={active ? `${styles.sectorCell} ${styles.sectorCellActive}` : styles.sectorCell}
                aria-pressed={active}
                onClick={() => {
                  stopTour();
                  setPresetId(option.id);
                }}
              >
                <span className={styles.sectorName}>{parts.title}</span>
                {parts.subtitle && <span className={styles.sectorSub}>{parts.subtitle}</span>}
                <span className={styles.sectorDelta}>
                  {p33 ? formatBrl(p33.answer.net_cash_payable_brl) : "n/d"}
                  {rel33 ? ` (${rel33})` : ""}
                </span>
              </button>
            );
          })}
        </div>

        {/* Accessible select (kept in sync for keyboard/E2E) + full operation facts */}
        <div className={styles.operationRow}>
          <label className={styles.operationLabel}>
            <span>Operação sintética</span>
            <select
              data-testid="preset-select"
              value={preset.id}
              onChange={(event) => {
                stopTour();
                setPresetId(event.target.value);
              }}
            >
              {presetsData.presets.map((option) => (
                <option key={option.id} value={option.id}>
                  {option.label}
                </option>
              ))}
            </select>
          </label>
          <dl className={styles.factStrip} aria-label="Parâmetros da operação">
            {facts.map((fact) => (
              <div key={fact.label}>
                <dt>{fact.label}</dt>
                <dd>{fact.value}</dd>
              </div>
            ))}
          </dl>
        </div>

        {/* 9-year ruled rail */}
        <div className={styles.yearRailWrap}>
          <div className={styles.yearRail} role="tablist" aria-label="Linha do tempo da reforma tributária">
            {YEARS.map((option, idx) => {
              const optionRow = findRow(preset, option);
              const active = option === row.year;
              return (
                <button
                  type="button"
                  role="tab"
                  aria-selected={active}
                  data-testid={`year-${option}`}
                  key={option}
                  className={active ? `${styles.yearStop} ${styles.yearStopActive}` : styles.yearStop}
                  onClick={() => selectYear(option)}
                  onKeyDown={(event) => handleYearKeyDown(event, idx)}
                >
                  <span className={styles.yearNumber}>{option}</span>
                  <span className={styles.yearEra}>{optionRow ? eraInfoOf(optionRow.answer.regime_era).short : "n/d"}</span>
                  <span className={styles.yearAmount}>
                    {optionRow ? formatBrl(optionRow.answer.net_cash_payable_brl) : "n/d"}
                  </span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Focused single-frame selected year panel */}
        <article className={styles.yearPanel} data-testid="selected-row" aria-labelledby="selected-year-title">
          <div className={styles.yearPanelTop}>
            <div>
              <h3 id="selected-year-title">
                {presetTitle.title} em {row.year}
              </h3>
              <p className={styles.eraMeta}>
                <span>{era.label}</span>
                <span>Data-base {row.as_of}</span>
              </p>
            </div>
            <div className={styles.amountBlock}>
              <span>Valor a recolher calculado pelo motor</span>
              <strong>{formatBrl(row.answer.net_cash_payable_brl)}</strong>
              <em>{deltaText}</em>
            </div>
          </div>

          <div className={styles.figureGrid}>
            <div>
              <span>Total destacado na nota</span>
              <strong>{formatBrl(row.answer.highlighted_tax_brl)}</strong>
            </div>
            <div>
              <span>Total da nota (saída do motor)</span>
              <strong>{formatBrl(row.answer.total_invoice_brl)}</strong>
            </div>
            <div>
              <span>Créditos na entrada</span>
              <strong>{formatBrl(row.answer.recoverable_credit_brl)}</strong>
              <small>Débito bruto, créditos fora do escopo</small>
            </div>
          </div>

          <div className={styles.compositionBlock}>
            <div className={styles.compositionTitle}>Composição do total destacado</div>
            {isZeroExport ? (
              <p className={styles.zeroNote}>
                Operação imune ou desonerada: total destacado de R$ 0,00 em {row.year}.
              </p>
            ) : (
              <>
                <div className={styles.compositionBar} aria-hidden="true">
                  {slices
                    .filter((slice) => slice.cents > 0)
                    .map((slice) => (
                      <span
                        key={slice.field}
                        className={`${styles.slice} ${styles[`slice_${slice.field}`]}`}
                        style={{ width: `${Math.max(1.5, (slice.cents / maxSliceTotal) * 100)}%` }}
                      />
                    ))}
                </div>
                <ul className={styles.compositionLegend}>
                  {slices.map((slice) => (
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

          {/* Data-driven coverage row (fixes 21/45 false green badge bug) */}
          <ul className={styles.coverageRow} aria-label="Cobertura da conferência">
            <li className={rfbChecked ? styles.coverOk : styles.coverNeutral}>
              <span className={rfbChecked ? styles.markOk : styles.markNeutral} aria-hidden="true" />
              CBS, IBS e IS: {rfbBadgeText}
            </li>
            <li className={estimated ? styles.coverWarn : styles.coverNeutral}>
              <span className={estimated ? styles.markWarn : styles.markNeutral} aria-hidden="true" />
              Alíquotas pós-2026: {estimated ? "estimativa do motor" : "não aplicável"}
            </li>
            <li className={styles.coverNeutral}>
              <span className={styles.markNeutral} aria-hidden="true" />
              Legados: {legacyBadgeText}
            </li>
          </ul>

          {/* Inline audit disclosures (restores FREEZE.md:52 proofGaps & 2026 NT 2025.002-RTC honesty) */}
          {(cashDiffers ||
            (gaps && gaps.unprovenLegacyCents !== null && gaps.unprovenLegacyCents !== 0) ||
            (gaps && gaps.componentGapCents !== null && gaps.componentGapCents !== 0)) && (
            <ul className={styles.auditNotes} aria-label="Notas de auditoria desta linha">
              {cashDiffers && (
                <li>
                  <strong>Ano-teste 2026 (LC 214 art. 348):</strong> total destacado ({formatBrl(row.answer.highlighted_tax_brl)}) inclui CBS/IBS em destaque; valor a recolher permanece {formatBrl(row.answer.net_cash_payable_brl)}. Pela NT 2025.002-RTC (regra VB01-10), o destaque de 2026 não soma ao vNFTot real da nota.
                </li>
              )}
              {gaps && gaps.unprovenLegacyCents !== null && gaps.unprovenLegacyCents !== 0 && (
                <li>
                  <strong>Lacuna declarada no DAG:</strong> {formatCentavos(Math.abs(gaps.unprovenLegacyCents))} de tributos legados (como IPI) entram no total do motor sem nó individual listado no DAG desta linha.
                </li>
              )}
              {gaps && gaps.componentGapCents !== null && gaps.componentGapCents !== 0 && (
                <li>
                  <strong>Diferença de arredondamento da nota:</strong> a soma de base líquida + tributo destacado difere em {formatCentavos(gaps.componentGapCents, { signed: true })} do total da nota emitido pelo motor.
                </li>
              )}
            </ul>
          )}

          {/* Compact deterministic year summary & tour bar (replaces 200-word left sidebar wall) */}
          <div className={styles.tourBar} aria-live="polite">
            <VoiceMark active={speaking} />
            <div className={styles.tourBody}>
              <p>
                <strong>
                  {row.year}, {era.title}:
                </strong>{" "}
                {era.body}
                {highlights.length > 0 ? ` ${highlights[0].text}` : ""}
              </p>
              <span className={styles.tourFoot}>
                {voiceCount > 0
                  ? "Roteiro fixo derivado dos artefatos. No tour guiado, o navegador lê este texto localmente."
                  : "Roteiro fixo derivado dos artefatos. Sem vozes de síntese neste navegador, o tour avança visualmente."}
              </span>
            </div>
          </div>
        </article>

        <details className={styles.proofDrawer} data-testid="proof-panel">
          <summary>Ver árvore de prova, fórmulas e citações legais de {row.year} ({row.proof_dag.length} passos)</summary>
          <ProofDagExplorer
            steps={row.proof_dag}
            coverage={row.coverage}
            title="Árvore de prova citável"
            contextLabel={`${presetTitle.title} (${row.year})`}
            headingLevel={3}
          />
        </details>
      </div>
    </section>
  );
}
