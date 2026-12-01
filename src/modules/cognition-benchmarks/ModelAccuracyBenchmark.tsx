"use client";

import { useMemo, useState } from "react";
import { brl, duelReplay, evalScorecard, evidenceData, pct } from "@/lib/data";
import type { EvalRow } from "@/lib/types";
import { evaluateSide, formatBrl, formatCentavos, truthTaxBrl } from "@/modules/duel/duelMath";
import styles from "./ModelAccuracyBenchmark.module.css";

type SplitKey = "val_cal" | "dev";
type MetricKey = "centavo" | "tolerance";

type ExtendedEvalRow = EvalRow & {
  accuracy_tolerance_brl?: string;
};

type ModelEntry = {
  id: string;
  label: string;
  subLabel: string;
  isHero: boolean;
  barTone: "hero" | "muted1" | "muted2" | "muted3";
  closedCentavo: number;
  statuteCentavo: number;
  closedTol: number;
  statuteTol: number;
  citationF1: number | null;
  unparseClosed: number;
  unparseStatute: number;
  nItems: number;
};

type BarItem = {
  id: string;
  topLine: string;
  bottomLine: string;
  score: number;
  isHero: boolean;
  barTone: ModelEntry["barTone"];
};

type ReplayCallout = {
  taskId: string;
  year: string;
  txValueLabel: string;
  engineLabel: string;
  closedErrLabel: string;
  statuteErrLabel: string;
  statuteErrSmall: boolean;
  takeaway: string;
};

const MODEL_ORDER = [
  "opencode-go/deepseek-v4.1-flash",
  "opencode-go/qwen3.8-flash",
  "opencode-go/glm-5.3-flash",
] as const;

const CALLOUT_TASK_IDS = ["dev_T6_0007", "dev_T6_0000"] as const;

function cleanModelName(modelId: string): string {
  return modelId.replace(/^opencode-go\//, "");
}

function splitModelLines(cleanName: string): [string, string] {
  const idx = cleanName.indexOf("-");
  if (idx <= 0) return [cleanName, ""];
  return [cleanName.slice(0, idx), cleanName.slice(idx + 1)];
}

function fmtInt(n: number): string {
  return n.toLocaleString("pt-BR");
}

function fmtF1(v: number | null): string {
  if (v === null || Number.isNaN(v)) return "n/d";
  return v.toFixed(2).replace(".", ",");
}

function BarPanelSvg({
  panelTitle,
  armTag,
  bars,
  hoveredId,
  onHover,
  staleRef,
  ariaLabel,
}: {
  panelTitle: string;
  armTag: string;
  bars: BarItem[];
  hoveredId: string | null;
  onHover: (id: string | null) => void;
  staleRef: number | null;
  ariaLabel: string;
}) {
  const vbWidth = 280;
  const vbHeight = 232;
  const padX = 14;
  const plotTop = 26;
  const plotH = 148;
  const baselineY = plotTop + plotH;
  const plotW = vbWidth - padX * 2;
  const count = Math.max(1, bars.length);
  const barW = count <= 2 ? 52 : 42;
  const gap = count <= 2 ? 32 : 18;
  const groupW = count * barW + (count - 1) * gap;
  const startX = padX + (plotW - groupW) / 2;

  const toneClass = (tone: BarItem["barTone"]) => {
    if (tone === "hero") return styles.barHero;
    if (tone === "muted1") return styles.barMuted1;
    if (tone === "muted2") return styles.barMuted2;
    return styles.barMuted3;
  };

  const refY = staleRef !== null ? baselineY - staleRef * plotH : null;

  return (
    <div className={styles.barPanel}>
      <div className={styles.panelHead}>
        <h4 className={styles.panelTitle}>{panelTitle}</h4>
        <span className={styles.panelTag}>{armTag}</span>
      </div>
      <svg
        viewBox={`0 0 ${vbWidth} ${vbHeight}`}
        className={styles.chartSvg}
        role="img"
        aria-label={ariaLabel}
        onMouseLeave={() => onHover(null)}
      >
        {refY !== null && (
          <line
            x1={padX}
            x2={vbWidth - padX}
            y1={refY}
            y2={refY}
            className={styles.refLine}
            vectorEffect="non-scaling-stroke"
          />
        )}

        {bars.map((item, idx) => {
          const x = startX + idx * (barW + gap);
          const barH = Math.max(2, item.score * plotH);
          const y = baselineY - barH;
          const cx = x + barW / 2;
          const dimmed = hoveredId !== null && hoveredId !== item.id;

          return (
            <g
              key={item.id}
              className={dimmed ? `${styles.barGroup} ${styles.barGroupDimmed}` : styles.barGroup}
              onMouseEnter={() => onHover(item.id)}
            >
              <rect
                x={x - gap / 2}
                y={0}
                width={barW + gap}
                height={vbHeight}
                fill="none"
                pointerEvents="all"
              />
              <rect x={x} y={y} width={barW} height={barH} rx={0} ry={0} className={toneClass(item.barTone)} />
              <text
                x={cx}
                y={y - 7}
                textAnchor="middle"
                aria-hidden="true"
                className={item.isHero ? styles.valueTextHero : styles.valueTextMuted}
              >
                {pct(item.score)}
              </text>
              <text
                x={cx}
                y={baselineY + 18}
                textAnchor="middle"
                aria-hidden="true"
                className={item.isHero ? styles.axisLabelHero : styles.axisLabelMuted}
              >
                {item.topLine}
              </text>
              {item.bottomLine ? (
                <text x={cx} y={baselineY + 32} textAnchor="middle" aria-hidden="true" className={styles.axisSubLabel}>
                  {item.bottomLine}
                </text>
              ) : null}
            </g>
          );
        })}

        <line
          x1={padX}
          x2={vbWidth - padX}
          y1={baselineY}
          y2={baselineY}
          className={styles.barBaseline}
          vectorEffect="non-scaling-stroke"
        />
      </svg>
    </div>
  );
}

export function ModelAccuracyBenchmark() {
  const [split, setSplit] = useState<SplitKey>("val_cal");
  const [metric, setMetric] = useState<MetricKey>("centavo");
  const [hoveredId, setHoveredId] = useState<string | null>(null);

  const allRows = evalScorecard.rows as ExtendedEvalRow[];
  const receipt = evidenceData.rfb_receipt;
  const negControl = (receipt.negative_control ?? {}) as { discrepancies?: number; n_compared?: number };
  const oracleScore = evidenceData.baseline_measurement_card.arms.oracle_engine?.exact_accuracy ?? 1;
  const staleScore = evidenceData.baseline_measurement_card.arms.stale_law?.exact_accuracy ?? null;

  const toleranceStr = useMemo(() => {
    const found = allRows.find((r) => typeof r.accuracy_tolerance_brl === "string");
    return found?.accuracy_tolerance_brl ?? receipt.tolerance_brl;
  }, [allRows, receipt.tolerance_brl]);

  const entries = useMemo<ModelEntry[]>(() => {
    const hero: ModelEntry = {
      id: "contabench",
      label: "contabench",
      subLabel: "Motor determinístico (referência)",
      isHero: true,
      barTone: "hero",
      closedCentavo: oracleScore,
      statuteCentavo: oracleScore,
      closedTol: oracleScore,
      statuteTol: oracleScore,
      citationF1: evidenceData.baseline_measurement_card.arms.oracle_engine?.citation_dag_f1 ?? 1,
      unparseClosed: 0,
      unparseStatute: 0,
      nItems: evidenceData.baseline_measurement_card.n_items,
    };

    const tones: Array<"muted1" | "muted2" | "muted3"> = ["muted1", "muted2", "muted3"];
    const llmEntries: ModelEntry[] = [];

    for (const modelId of MODEL_ORDER) {
      const closed = allRows.find(
        (r) =>
          r.split === split &&
          r.model_id === modelId &&
          r.seed === 0 &&
          r.prompt_variant === 0 &&
          r.arm === "arm0_parametric",
      );
      const statute = allRows.find(
        (r) =>
          r.split === split &&
          r.model_id === modelId &&
          r.seed === 0 &&
          r.prompt_variant === 0 &&
          r.arm === "arm1b_oracle_statute",
      );
      if (!closed || !statute) continue;
      const clean = cleanModelName(modelId);
      const tone = tones[llmEntries.length % tones.length];
      llmEntries.push({
        id: clean,
        label: clean,
        subLabel: "LLM gravado (piloto)",
        isHero: false,
        barTone: tone,
        closedCentavo: closed.centavo_accuracy,
        statuteCentavo: statute.centavo_accuracy,
        closedTol: closed.exact_accuracy,
        statuteTol: statute.exact_accuracy,
        citationF1: statute.citation_dag_f1,
        unparseClosed: closed.n_unparseable,
        unparseStatute: statute.n_unparseable,
        nItems: statute.n_items,
      });
    }

    return [hero, ...llmEntries];
  }, [allRows, oracleScore, split]);

  const callouts = useMemo<ReplayCallout[]>(() => {
    const out: ReplayCallout[] = [];
    for (const taskId of CALLOUT_TASK_IDS) {
      const ex = duelReplay.examples.find((item) => item.task_id === taskId);
      if (!ex) continue;
      const truth = truthTaxBrl(ex);
      const closedEval = evaluateSide(ex.closed_book, truth);
      const statuteEval = evaluateSide(ex.oracle_statute, truth);
      const year = ex.as_of.slice(0, 4);
      const closedErrLabel =
        closedEval.errorCentavos !== null
          ? formatCentavos(closedEval.errorCentavos, { signed: true })
          : "ilegível";
      const statuteErrLabel =
        statuteEval.errorCentavos !== null
          ? formatCentavos(statuteEval.errorCentavos, { signed: true })
          : "ilegível";
      const smallDiff =
        statuteEval.errorCentavos !== null &&
        Math.abs(statuteEval.errorCentavos) > 0 &&
        Math.abs(statuteEval.errorCentavos) <= 5;
      const takeaway = smallDiff
        ? "Passa na tolerância frouxa, mas falha no acerto ao centavo mesmo com a lei no prompt."
        : "Diverge de forma relevante mesmo recebendo o texto integral da lei no prompt.";
      out.push({
        taskId: ex.task_id,
        year,
        txValueLabel: formatBrl(ex.transaction_value_brl),
        engineLabel: formatBrl(truth),
        closedErrLabel,
        statuteErrLabel,
        statuteErrSmall: smallDiff,
        takeaway,
      });
    }
    return out;
  }, []);

  const llmItemsCount = entries.find((e) => !e.isHero)?.nItems ?? 0;
  const metricLabel = metric === "centavo" ? `Ao centavo (${brl(receipt.tolerance_brl)})` : `Tolerância ±${brl(toleranceStr)}`;

  const closedBars: BarItem[] = entries.map((e) => {
    const [top, bot] = e.isHero ? ["contabench", "motor"] : splitModelLines(e.label);
    return {
      id: e.id,
      topLine: top,
      bottomLine: bot,
      score: metric === "centavo" ? e.closedCentavo : e.closedTol,
      isHero: e.isHero,
      barTone: e.barTone,
    };
  });

  const statuteBars: BarItem[] = entries.map((e) => {
    const [top, bot] = e.isHero ? ["contabench", "motor"] : splitModelLines(e.label);
    return {
      id: e.id,
      topLine: top,
      bottomLine: bot,
      score: metric === "centavo" ? e.statuteCentavo : e.statuteTol,
      isHero: e.isHero,
      barTone: e.barTone,
    };
  });

  const closedAria = `Gráfico de barras sem texto da lei (${split}, ${metricLabel}): ${closedBars
    .map((b) => `${b.id} ${pct(b.score)}`)
    .join(", ")}.`;

  const statuteAria = `Gráfico de barras com texto integral da lei (${split}, ${metricLabel}): ${statuteBars
    .map((b) => `${b.id} ${pct(b.score)}`)
    .join(", ")}.`;

  return (
    <article
      className={styles.root}
      data-testid="bench-model-accuracy"
      aria-labelledby="bench-model-accuracy-title"
    >
      <div className={styles.header}>
        <p className={styles.kicker}>BENCHMARK 02 · LLMS GRAVADOS VS. MOTOR DETERMINÍSTICO</p>
        <h3 id="bench-model-accuracy-title" className={styles.title}>
          Modelos de linguagem erram ao centavo, mesmo com a lei no prompt
        </h3>
        <p className={styles.subtitle}>
          Execuções gravadas do piloto contabench ({fmtInt(llmItemsCount)} itens em <code>{split}</code>), comparando
          respostas sem texto legal e com texto integral da lei contra a referência determinística do motor.
        </p>
      </div>

      <div className={styles.controls}>
        <div className={styles.controlGroup}>
          <span className={styles.controlLabel}>Split piloto</span>
          <div className={styles.segmented} role="group" aria-label="Selecionar split do piloto">
            <button
              type="button"
              className={split === "val_cal" ? `${styles.segButton} ${styles.segButtonActive}` : styles.segButton}
              aria-pressed={split === "val_cal"}
              onClick={() => setSplit("val_cal")}
            >
              val_cal (3 modelos)
            </button>
            <button
              type="button"
              className={split === "dev" ? `${styles.segButton} ${styles.segButtonActive}` : styles.segButton}
              aria-pressed={split === "dev"}
              onClick={() => setSplit("dev")}
            >
              dev (deepseek)
            </button>
          </div>
        </div>

        <div className={styles.controlGroup}>
          <span className={styles.controlLabel}>Métrica</span>
          <div className={styles.segmented} role="group" aria-label="Selecionar métrica de acerto">
            <button
              type="button"
              className={metric === "centavo" ? `${styles.segButton} ${styles.segButtonActive}` : styles.segButton}
              aria-pressed={metric === "centavo"}
              onClick={() => setMetric("centavo")}
            >
              Ao centavo ({brl(receipt.tolerance_brl)})
            </button>
            <button
              type="button"
              className={metric === "tolerance" ? `${styles.segButton} ${styles.segButtonActive}` : styles.segButton}
              aria-pressed={metric === "tolerance"}
              onClick={() => setMetric("tolerance")}
            >
              ±{brl(toleranceStr)}
            </button>
          </div>
        </div>
      </div>

      <p className={styles.srLive} aria-live="polite">
        Exibindo split {split} com métrica {metricLabel}.
      </p>

      <div className={styles.barStrip}>
        <BarPanelSvg
          panelTitle="Sem texto da lei"
          armTag="arm0_parametric"
          bars={closedBars}
          hoveredId={hoveredId}
          onHover={setHoveredId}
          staleRef={staleScore}
          ariaLabel={closedAria}
        />
        <BarPanelSvg
          panelTitle="Com texto integral da lei"
          armTag="arm1b_oracle_statute"
          bars={statuteBars}
          hoveredId={hoveredId}
          onHover={setHoveredId}
          staleRef={null}
          ariaLabel={statuteAria}
        />
      </div>

      {staleScore !== null ? (
        <p className={styles.staleNote}>
          <strong>Linha tracejada ({pct(staleScore)}):</strong> piso <code>stale_law</code> (ERP com regra desatualizada
          no cartão de medição). Sem o texto da lei, todos os modelos gravados ficam abaixo desse piso.
        </p>
      ) : null}

      <div className={styles.leaderboard}>
        <div className={styles.leaderboardHead}>
          <h4 className={styles.leaderboardTitle}>Quadro comparativo gravado ({split})</h4>
          <span className={styles.leaderboardMeta}>
            {metricLabel} · semente 0 · {fmtInt(llmItemsCount)} itens
          </span>
        </div>

        <div
          className={styles.tableWrap}
          role="region"
          aria-label={`Quadro comparativo de acerto no piloto ${split}`}
          tabIndex={0}
        >
          <table className={styles.table}>
            <thead>
              <tr>
                <th scope="col">Sistema</th>
                <th scope="col">Sem lei</th>
                <th scope="col">Com lei</th>
                <th scope="col" className={styles.numCol}>
                  F1 citação
                </th>
                <th scope="col" className={styles.numCol}>
                  Ilegíveis (sem / com lei)
                </th>
              </tr>
            </thead>
            <tbody>
              {entries.map((row) => {
                const closedVal = metric === "centavo" ? row.closedCentavo : row.closedTol;
                const statuteVal = metric === "centavo" ? row.statuteCentavo : row.statuteTol;
                const closedBarPct = `${Math.round(closedVal * 1000) / 10}%`;
                const statuteBarPct = `${Math.round(statuteVal * 1000) / 10}%`;
                const hasUnparse = row.unparseClosed > 0 || row.unparseStatute > 0;

                return (
                  <tr key={row.id} className={row.isHero ? styles.heroRow : undefined}>
                    <th scope="row" className={styles.systemCell}>
                      <span className={styles.systemName}>{row.label}</span>
                      <span className={styles.systemSub}>
                        {row.isHero
                          ? `${fmtInt(receipt.n_discrepancies)} dif. em ${fmtInt(receipt.n_compared)} vetores RFB`
                          : row.subLabel}
                      </span>
                    </th>
                    <td className={styles.barCell}>
                      <span className={styles.metricTrackRow}>
                        <span className={styles.track} aria-hidden="true">
                          <span
                            className={row.isHero ? styles.trackFillHero : styles.trackFillMuted}
                            style={{ width: closedBarPct }}
                          />
                        </span>
                        <span className={styles.scoreMono}>{pct(closedVal)}</span>
                      </span>
                    </td>
                    <td className={styles.barCell}>
                      <span className={styles.metricTrackRow}>
                        <span className={styles.track} aria-hidden="true">
                          <span
                            className={row.isHero ? styles.trackFillHero : styles.trackFillMuted}
                            style={{ width: statuteBarPct }}
                          />
                        </span>
                        <span className={styles.scoreMono}>{pct(statuteVal)}</span>
                      </span>
                    </td>
                    <td className={styles.numCell}>{fmtF1(row.citationF1)}</td>
                    <td className={hasUnparse ? `${styles.numCell} ${styles.unparseWarn}` : styles.numCell}>
                      {row.isHero ? "0" : `${row.unparseClosed} / ${row.unparseStatute}`}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      {callouts.length > 0 ? (
        <div className={styles.replayStrip}>
          <div className={styles.replayHead}>
            <h4 className={styles.replayTitle}>
              Exemplos concretos do replay gravado ({cleanModelName(duelReplay.model_id)})
            </h4>
            <a href="#duelo" className={styles.duelLink}>
              Abrir duelo gravado →
            </a>
          </div>
          <div className={styles.replayGrid}>
            {callouts.map((item) => (
              <div key={item.taskId} className={styles.replayCard}>
                <div className={styles.replayMeta}>
                  <code className={styles.taskChip}>{item.taskId}</code>
                  <span className={styles.taskContext}>
                    {item.year} · base {item.txValueLabel}
                  </span>
                </div>
                <dl className={styles.replayFacts}>
                  <div className={styles.replayFact}>
                    <dt>Motor</dt>
                    <dd>{item.engineLabel}</dd>
                  </div>
                  <div className={styles.replayFact}>
                    <dt>Erro sem lei</dt>
                    <dd className={styles.errHigh}>{item.closedErrLabel}</dd>
                  </div>
                  <div className={styles.replayFact}>
                    <dt>Erro com lei</dt>
                    <dd className={item.statuteErrSmall ? styles.errTiny : styles.errHigh}>
                      {item.statuteErrLabel}
                    </dd>
                  </div>
                </dl>
                <p className={styles.replayNote}>{item.takeaway}</p>
              </div>
            ))}
          </div>
        </div>
      ) : null}

      <p className={styles.footnote}>
        Metodologia e limites: execuções gravadas do piloto em <code>dev</code> e <code>val_cal</code> (não são chamadas
        ao vivo; <code>test_frozen</code> permanece intocado). O teto de tokens de saída não foi aplicado de forma
        uniforme entre os modelos, portanto este quadro não ranqueia LLMs entre si. O motor <code>contabench</code> atua
        como referência determinística e teve aritmética CBS/IBS/IS conferida contra a calculadora open-source da Receita
        Federal em {fmtInt(receipt.n_compared)} de {fmtInt(receipt.n_vectors)} vetores ({fmtInt(receipt.n_discrepancies)}{" "}
        divergências a {brl(receipt.tolerance_brl)}; controle negativo com {negControl.discrepancies ?? "n/d"} falhas em{" "}
        {negControl.n_compared === undefined ? "n/d" : fmtInt(negControl.n_compared)} vetores).
      </p>
    </article>
  );
}
