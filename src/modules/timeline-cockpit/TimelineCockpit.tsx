"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { presetsData } from "@/lib/data";
import type { Preset, PresetRow } from "@/lib/types";
import { ProofDagExplorer } from "@/modules/proof-dag";
import { buildPresetCsv, csvFilename, downloadCsv } from "@/modules/time-machine/csv";
import { eraInfoOf, eraHighlights } from "@/modules/time-machine/eras";
import { COMPOSITION_LABELS, presetFacts } from "@/modules/time-machine/labels";
import { formatBrl, formatCentavos, formatRelativeChange, toCentavos } from "@/modules/time-machine/money";
import {
  amountDelta,
  composition,
  findPreset,
  findRow,
  usesEstimatedRates,
  yearsOf,
} from "@/modules/time-machine/selectors";
import styles from "./TimelineCockpit.module.css";

const YEARS = [2025, 2026, 2027, 2028, 2029, 2030, 2031, 2032, 2033];

function VoiceMark({ active }: { active: boolean }) {
  return (
    <svg
      className={active ? `${styles.voiceMark} ${styles.voiceMarkActive}` : styles.voiceMark}
      viewBox="-6 -6 131.16 113.88"
      role="img"
      aria-label="Guia de voz"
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
  if (!delta) return "A diferença contra 2025 não pôde ser lida nesta linha.";
  const absolute = formatCentavos(Math.abs(delta.deltaCents));
  const relative = formatRelativeChange(delta.deltaCents, delta.baselineCents);
  if (delta.deltaCents === 0) return "O valor é igual ao de 2025.";
  const direction = delta.deltaCents < 0 ? "menor" : "maior";
  return `O valor é ${absolute}${relative ? ` (${relative})` : ""} ${direction} que em 2025.`;
}

function voiceScript(preset: Preset, row: PresetRow, baseline: PresetRow | undefined): string {
  const era = eraInfoOf(row.answer.regime_era);
  const amount = formatBrl(row.answer.net_cash_payable_brl);
  const estimated = usesEstimatedRates(row)
    ? "As alíquotas de referência depois de 2026 são estimativas do motor, não alíquotas fixadas em lei."
    : "A cobertura da conferência e os limites ficam indicados na tela.";
  return `${row.year}. ${era.title}. O valor a recolher calculado pelo motor é ${amount}. ${deltaSentence(row, baseline)} ${estimated}`;
}

function coverageSentence(row: PresetRow): string {
  if (usesEstimatedRates(row)) {
    return "Alíquotas pós-2026: estimativa do motor. A aritmética CBS/IBS/IS foi comparada com a Receita no escopo medido; tributos legados são modelo próprio.";
  }
  if (row.year === 2025) {
    return "Tributos legados são modelo próprio e ficam fora do recibo da Receita; a lacuna de prova é declarada.";
  }
  return "A aritmética CBS/IBS/IS foi comparada com a Receita no escopo medido; tributos legados e créditos têm limite explícito.";
}

function moneyText(value: string): string {
  return formatBrl(value);
}

export function TimelineCockpit() {
  const first = presetsData.presets[0];
  const [presetId, setPresetId] = useState(first.id);
  const [requestedYear, setRequestedYear] = useState(2027);
  const [tourActive, setTourActive] = useState(false);
  const [speechSupported, setSpeechSupported] = useState(false);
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
  const script = preset && row ? voiceScript(preset, row, baseline) : "";

  useEffect(() => {
    setSpeechSupported(typeof window !== "undefined" && "speechSynthesis" in window);
  }, []);

  const cancelVoice = useCallback(() => {
    if (typeof window !== "undefined" && "speechSynthesis" in window) window.speechSynthesis.cancel();
    setSpeaking(false);
  }, []);

  const stopTour = useCallback(() => {
    setTourActive(false);
    cancelVoice();
  }, [cancelVoice]);

  const selectYear = useCallback((nextYear: number) => {
    stopTour();
    setRequestedYear(nextYear);
  }, [stopTour]);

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
    let timer: number | undefined;

    const advance = () => {
      if (cancelled) return;
      const index = years.indexOf(row.year);
      if (index >= years.length - 1) {
        setTourActive(false);
        setSpeaking(false);
      } else {
        setRequestedYear(years[index + 1]);
      }
    };

    if (speechSupported) {
      const utterance = new SpeechSynthesisUtterance(script);
      utterance.lang = "pt-BR";
      utterance.rate = 0.96;
      const voices = window.speechSynthesis.getVoices();
      const ptVoice = voices.find((voice) => voice.lang.toLowerCase().startsWith("pt-br"))
        ?? voices.find((voice) => voice.lang.toLowerCase().startsWith("pt"));
      if (ptVoice) utterance.voice = ptVoice;
      utterance.onend = () => {
        if (cancelled) return;
        setSpeaking(false);
        timer = window.setTimeout(advance, 500);
      };
      utterance.onerror = () => {
        if (cancelled) return;
        setSpeaking(false);
        timer = window.setTimeout(advance, 5200);
      };
      window.speechSynthesis.cancel();
      setSpeaking(true);
      window.speechSynthesis.speak(utterance);
    } else {
      timer = window.setTimeout(advance, 5200);
    }

    return () => {
      cancelled = true;
      if (timer !== undefined) window.clearTimeout(timer);
      if (speechSupported) window.speechSynthesis.cancel();
      setSpeaking(false);
    };
  }, [tourActive, row, preset, years, script, speechSupported]);

  useEffect(() => () => cancelVoice(), [cancelVoice]);

  const delta = row && baseline && row.year !== baseline.year
    ? amountDelta(row, baseline, "net_cash_payable_brl")
    : null;
  const deltaText = delta
    ? `${formatCentavos(delta.deltaCents, { signed: true })}${formatRelativeChange(delta.deltaCents, delta.baselineCents) ? ` (${formatRelativeChange(delta.deltaCents, delta.baselineCents)})` : ""} vs 2025`
    : row?.year === 2025
      ? "Ano-base"
      : "Comparação indisponível";

  if (!preset || !row || !era) return null;

  return (
    <section className={styles.cockpit} id="simulador" aria-labelledby="timeline-title">
      <div className={styles.cockpitHeader}>
        <div>
          <p className={styles.kicker}>Demonstração guiada · dados estáticos</p>
          <h2 id="timeline-title">Uma operação. Nove anos. Uma linha do tempo.</h2>
          <p className={styles.lede}>
            Percorra 2025–2033 com o motor determinístico. O guia de voz lê um roteiro fixo derivado dos artefatos; não é um modelo respondendo ao vivo.
          </p>
        </div>
        <div className={styles.headerActions}>
          <button type="button" className={styles.secondaryButton} onClick={() => downloadCsv(csvFilename(preset), buildPresetCsv(preset, presetsData))}>
            Exportar CSV
          </button>
          <button type="button" className={styles.tourButton} onClick={startTour} aria-pressed={tourActive}>
            {tourActive ? "Parar tour guiado" : "Iniciar tour guiado"}
          </button>
        </div>
      </div>

      <div className={styles.operationRow}>
        <label className={styles.operationLabel}>
          Operação sintética
          <select
            data-testid="preset-select"
            value={preset.id}
            onChange={(event) => {
              stopTour();
              setPresetId(event.target.value);
            }}
          >
            {presetsData.presets.map((option) => (
              <option key={option.id} value={option.id}>{option.label}</option>
            ))}
          </select>
        </label>
        <dl className={styles.factStrip} aria-label="Fatores da operação">
          {facts.slice(0, 4).map((fact) => (
            <div key={fact.label}>
              <dt>{fact.label}</dt>
              <dd>{fact.value}</dd>
            </div>
          ))}
        </dl>
      </div>

      <div className={styles.yearRailWrap}>
        <div className={styles.yearRail} role="tablist" aria-label="Linha do tempo da reforma tributária">
          {YEARS.map((option) => {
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
              >
                <span className={styles.yearNumber}>{option}</span>
                <span className={styles.yearEra}>{optionRow ? eraInfoOf(optionRow.answer.regime_era).short : "—"}</span>
                <span className={styles.yearAmount}>{optionRow ? moneyText(optionRow.answer.net_cash_payable_brl) : "—"}</span>
              </button>
            );
          })}
        </div>
      </div>

      <div className={styles.stage}>
        <aside className={styles.voicePanel} aria-labelledby="voice-title">
          <div className={styles.voiceTop}>
            <VoiceMark active={speaking} />
            <div>
              <p className={styles.voiceLabel}>Guia de voz</p>
              <h3 id="voice-title">{row.year}: {era.title}</h3>
            </div>
          </div>
          <div className={styles.voiceScript} aria-live="polite">
            <p><strong>O número.</strong> Valor a recolher calculado pelo motor: {formatBrl(row.answer.net_cash_payable_brl)}. {deltaSentence(row, baseline)}</p>
            <p><strong>O que muda.</strong> {era.body}</p>
            {highlights.map((highlight) => <p key={highlight.ruleId}><strong>Na prova.</strong> {highlight.text}</p>)}
            <p><strong>O limite.</strong> {coverageSentence(row)}</p>
          </div>
          <p className={styles.voiceNote}>
            {speechSupported
              ? "No tour guiado, a voz é a síntese de fala do navegador lendo este roteiro fixo. Nenhum texto é gerado ao vivo."
              : "Este navegador não expõe síntese de fala; o tour continua visualmente com o mesmo roteiro fixo."}
          </p>
        </aside>

        <article className={styles.yearPanel} data-testid="selected-row" aria-labelledby="selected-year-title">
          <div className={styles.yearPanelTop}>
            <div>
              <p className={styles.eraLabel}>{era.label}</p>
              <h3 id="selected-year-title">{preset.label} em {row.year}</h3>
              <p className={styles.dateLine}>Data-base {row.as_of}</p>
            </div>
            <div className={styles.amountBlock}>
              <span>Valor a recolher calculado pelo motor</span>
              <strong>{formatBrl(row.answer.net_cash_payable_brl)}</strong>
              <em>{deltaText}</em>
            </div>
          </div>

          <div className={styles.figureGrid}>
            <div><span>Total destacado na nota</span><strong>{formatBrl(row.answer.highlighted_tax_brl)}</strong></div>
            <div><span>Total da nota</span><strong>{formatBrl(row.answer.total_invoice_brl)}</strong></div>
            <div><span>Crédito recuperável informado</span><strong>{formatBrl(row.answer.recoverable_credit_brl)}</strong></div>
          </div>

          <div className={styles.compositionBlock}>
            <div className={styles.compositionTitle}>Composição do total destacado</div>
            <div className={styles.compositionBar} aria-hidden="true">
              {slices.filter((slice) => slice.cents > 0).map((slice) => (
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
          </div>

          <ul className={styles.coverageRow} aria-label="Cobertura da conferência">
            <li className={styles.coverOk}>CBS, IBS e IS: método comparado com Receita</li>
            <li className={usesEstimatedRates(row) ? styles.coverWarn : styles.coverNeutral}>Alíquotas pós-2026: {usesEstimatedRates(row) ? "estimativa" : "não aplicável"}</li>
            <li className={styles.coverNeutral}>Tributos legados: modelo próprio</li>
          </ul>
        </article>
      </div>

      <details className={styles.proofDrawer} data-testid="proof-panel">
        <summary>Ver prova, fórmulas e citações de {row.year}</summary>
        <ProofDagExplorer
          steps={row.proof_dag}
          coverage={row.coverage}
          title="Proof-DAG citável"
          contextLabel={`${preset.label} · ${row.year}`}
          headingLevel={3}
        />
      </details>
    </section>
  );
}
