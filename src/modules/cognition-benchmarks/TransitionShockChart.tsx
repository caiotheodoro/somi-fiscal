"use client";

import { useMemo, useState } from "react";
import { presetsData, rateSensitivityData } from "@/lib/data";
import { formatBrl, formatRate, formatRelativeChange, toCentavos } from "@/modules/time-machine/money";
import styles from "./TransitionShockChart.module.css";

interface PointSample {
  year: number;
  pctVal: number;
  amountText: string;
  amountCents: number;
  lowPct: number;
  highPct: number;
  lowAmountText: string;
  highAmountText: string;
}

interface SectorSeries {
  id: string;
  shortName: string;
  lineColor: string;
  badgeFill: string;
  isPrimary: boolean;
  netText: string;
  points: PointSample[];
  deltaLabel: string;
  endPctLabel: string;
}

const SERIES_STYLE: Record<
  string,
  { shortName: string; lineColor: string; badgeFill: string; isPrimary: boolean; order: number }
> = {
  "industria-moveis": {
    shortName: "Indústria B2B",
    lineColor: "#e85a19",
    badgeFill: "#c2440d",
    isPrimary: true,
    order: 0,
  },
  "servico-tecnologia": {
    shortName: "Serviço TI",
    lineColor: "#2143b9",
    badgeFill: "#2143b9",
    isPrimary: true,
    order: 1,
  },
  "bebida-acucarada": {
    shortName: "Bebida IS",
    lineColor: "#b02b27",
    badgeFill: "#b02b27",
    isPrimary: false,
    order: 2,
  },
  "cesta-reducao": {
    shortName: "Alimentos",
    lineColor: "#246e3a",
    badgeFill: "#246e3a",
    isPrimary: false,
    order: 3,
  },
  exportacao: {
    shortName: "Exportação",
    lineColor: "#5c5855",
    badgeFill: "#5c5855",
    isPrimary: false,
    order: 4,
  },
};

const VIEW_W = 760;
const VIEW_H = 404;
const PAD_LEFT = 58;
const PAD_TOP = 54;
const PLOT_W = 528;
const PLOT_H = 264;
const Y_MAX = 50;
const Y_TICKS = [0, 10, 20, 30, 40, 50];

function pctPt(val: number): string {
  return `${val.toFixed(1).replace(".", ",")}%`;
}

function calcRatioPct(partCents: number, baseCents: number): number {
  if (baseCents <= 0) return 0;
  return (partCents / baseCents) * 100;
}

function xForIndex(index: number, count: number): number {
  if (count <= 1) return 0;
  return (index / (count - 1)) * PLOT_W;
}

function yForValue(val: number): number {
  const clamped = Math.max(0, Math.min(Y_MAX, val));
  return PLOT_H - (clamped / Y_MAX) * PLOT_H;
}

function buildSeries(): SectorSeries[] {
  const lowSchedule = rateSensitivityData.schedules.cf_senate_24_5;
  const highSchedule = rateSensitivityData.schedules.cf_senate_28_0;

  const list: SectorSeries[] = presetsData.presets.map((preset) => {
    const meta = SERIES_STYLE[preset.id] ?? {
      shortName: preset.label,
      lineColor: "#5c5855",
      badgeFill: "#5c5855",
      isPrimary: false,
      order: 9,
    };

    const netRaw = String(preset.facts.net_price_ex_tax_brl ?? "0");
    const baseCents = toCentavos(netRaw) ?? 0;

    const lowPreset = lowSchedule?.presets.find((item) => item.id === preset.id);
    const highPreset = highSchedule?.presets.find((item) => item.id === preset.id);

    const points: PointSample[] = preset.rows.map((row) => {
      const cashRaw = row.answer.net_cash_payable_brl;
      const valCents = toCentavos(cashRaw) ?? 0;
      const lowRow = lowPreset?.rows.find((r) => r.year === row.year);
      const highRow = highPreset?.rows.find((r) => r.year === row.year);
      const lowRaw = lowRow?.answer.net_cash_payable_brl ?? cashRaw;
      const highRaw = highRow?.answer.net_cash_payable_brl ?? cashRaw;
      const lowCents = toCentavos(lowRaw) ?? valCents;
      const highCents = toCentavos(highRaw) ?? valCents;

      return {
        year: row.year,
        pctVal: calcRatioPct(valCents, baseCents),
        amountText: formatBrl(cashRaw),
        amountCents: valCents,
        lowPct: calcRatioPct(lowCents, baseCents),
        highPct: calcRatioPct(highCents, baseCents),
        lowAmountText: formatBrl(lowRaw),
        highAmountText: formatBrl(highRaw),
      };
    });

    const first = points[0];
    const last = points[points.length - 1];
    const diffCents = (last?.amountCents ?? 0) - (first?.amountCents ?? 0);
    const rel = first ? formatRelativeChange(diffCents, first.amountCents, 1) : null;

    return {
      id: preset.id,
      shortName: meta.shortName,
      lineColor: meta.lineColor,
      badgeFill: meta.badgeFill,
      isPrimary: meta.isPrimary,
      netText: formatBrl(netRaw),
      points,
      deltaLabel: rel ?? "0,0%",
      endPctLabel: last ? pctPt(last.pctVal) : "0,0%",
    };
  });

  return list.sort((a, b) => (SERIES_STYLE[a.id]?.order ?? 9) - (SERIES_STYLE[b.id]?.order ?? 9));
}

function resolveBadgeY(
  items: { id: string; idealY: number }[],
  minGap: number,
  minY: number,
  maxY: number,
): Record<string, number> {
  const sorted = [...items].sort((a, b) => a.idealY - b.idealY);
  const placed: { id: string; y: number }[] = [];

  for (const item of sorted) {
    let y = Math.max(minY, Math.min(maxY, item.idealY));
    if (placed.length > 0) {
      const prev = placed[placed.length - 1];
      if (y - prev.y < minGap) {
        y = prev.y + minGap;
      }
    }
    placed.push({ id: item.id, y });
  }

  for (let i = placed.length - 1; i >= 0; i -= 1) {
    if (placed[i].y > maxY) {
      placed[i].y = maxY;
    }
    if (i > 0 && placed[i].y - placed[i - 1].y < minGap) {
      placed[i - 1].y = Math.max(minY, placed[i].y - minGap);
    }
  }

  const out: Record<string, number> = {};
  for (const entry of placed) out[entry.id] = entry.y;
  return out;
}

export function TransitionShockChart() {
  const allSeries = useMemo(() => buildSeries(), []);
  const years = presetsData.years;

  const [scope, setScope] = useState<"focus" | "all">("focus");
  const [showBand, setShowBand] = useState<boolean>(true);
  const [activeYear, setActiveYear] = useState<number>(2033);
  const [hoveredSeriesId, setHoveredSeriesId] = useState<string | null>(null);

  const visibleSeries = useMemo(
    () => (scope === "focus" ? allSeries.filter((s) => s.isPrimary) : allSeries),
    [allSeries, scope],
  );

  const indSeries = allSeries.find((s) => s.id === "industria-moveis");
  const srvSeries = allSeries.find((s) => s.id === "servico-tecnologia");
  const bebSeries = allSeries.find((s) => s.id === "bebida-acucarada");
  const aliSeries = allSeries.find((s) => s.id === "cesta-reducao");

  const lowLabel = formatRate(rateSensitivityData.total_reference_rates.cf_senate_24_5) ?? "24,5%";
  const highLabel = formatRate(rateSensitivityData.total_reference_rates.cf_senate_28_0) ?? "28,0%";

  const indRel = indSeries?.deltaLabel ?? "";
  const srvRel = srvSeries?.deltaLabel ?? "";
  const aliRel = aliSeries?.deltaLabel ?? "";
  const bebRel = bebSeries?.deltaLabel ?? "";

  const activeIdx = Math.max(0, years.indexOf(activeYear));
  const activeX = xForIndex(activeIdx, years.length);

  const x2027 = xForIndex(Math.max(0, years.indexOf(2027)), years.length);
  const x2029 = xForIndex(Math.max(0, years.indexOf(2029)), years.length);
  const x2032 = xForIndex(Math.max(0, years.indexOf(2032)), years.length);

  const badgePositions = useMemo(() => {
    const targets = visibleSeries.map((s) => {
      const endPt = s.points[s.points.length - 1];
      const baseY = yForValue(endPt?.pctVal ?? 0);
      const bias = s.id === "industria-moveis" ? -10 : s.id === "servico-tecnologia" ? 10 : 0;
      return { id: s.id, idealY: baseY + bias };
    });
    return resolveBadgeY(targets, 21, 10, PLOT_H - 6);
  }, [visibleSeries]);

  const srv2027 = srvSeries?.points.find((p) => p.year === 2027);
  const srv2027Y = srv2027 ? yForValue(srv2027.pctVal) : PLOT_H;

  const ariaSummary = `Gráfico de linhas da carga tributária sobre o preço líquido de 2025 a 2033 por setor, na alíquota de referência estimada: indústria de móveis varia ${indRel}, serviço de tecnologia varia ${srvRel} após queda temporária em 2027, alimentos com redução variam ${aliRel}, e bebida açucarada com Imposto Seletivo hipotético varia ${bebRel}. A faixa sombreada indica os cenários contrafactuais do Senado (${lowLabel} a ${highLabel}).`;

  const makePath = (pts: PointSample[]) =>
    pts
      .map((pt, i) => `${i === 0 ? "M" : "L"}${xForIndex(i, years.length).toFixed(1)},${yForValue(pt.pctVal).toFixed(1)}`)
      .join(" ");

  const makeBandPolygon = (pts: PointSample[]) => {
    const upper = pts.map((pt, i) => `${xForIndex(i, years.length).toFixed(1)},${yForValue(pt.highPct).toFixed(1)}`);
    const lower = [...pts]
      .reverse()
      .map((pt, revIdx) => {
        const i = pts.length - 1 - revIdx;
        return `${xForIndex(i, years.length).toFixed(1)},${yForValue(pt.lowPct).toFixed(1)}`;
      });
    return [...upper, ...lower].join(" ");
  };

  return (
    <figure className={styles.figure} data-testid="bench-sector-shock">
      <div className={styles.header}>
        <div className={styles.titleGroup}>
          <p className={styles.kicker}>BENCHMARK 01 · IMPACTO POR SETOR (2025 A 2033)</p>
          <h3 className={styles.title}>
            A mesma reforma corta {indRel} na indústria e sobe {srvRel} em tecnologia
          </h3>
          <p className={styles.subtitle}>
            Carga tributária sobre o preço líquido sem imposto de 2025 a 2033, com a faixa de sensibilidade estimada
            pelo Senado.
          </p>
        </div>

        <div className={styles.controls}>
          <div className={styles.segmented} role="group" aria-label="Setores exibidos no gráfico">
            <button
              type="button"
              className={`${styles.toggleBtn} ${scope === "focus" ? styles.toggleBtnActive : ""}`}
              aria-pressed={scope === "focus"}
              onClick={() => setScope("focus")}
            >
              Indústria e TI
            </button>
            <button
              type="button"
              className={`${styles.toggleBtn} ${scope === "all" ? styles.toggleBtnActive : ""}`}
              aria-pressed={scope === "all"}
              onClick={() => setScope("all")}
            >
              Todos os 5 setores
            </button>
          </div>

          <button
            type="button"
            className={`${styles.bandBtn} ${showBand ? styles.bandBtnActive : ""}`}
            aria-pressed={showBand}
            onClick={() => setShowBand((prev) => !prev)}
          >
            <span className={styles.bandSwatch} aria-hidden="true" />
            Faixa Senado ({lowLabel} a {highLabel})
          </button>
        </div>
      </div>

      <div className={styles.plotStage}>
        <div className={styles.chartPillTitle} aria-hidden="true">
          <span>Reforma 2025 a 2033</span>
          <span className={styles.titleChip}>Carga sobre preço líquido</span>
          <span className={styles.titleVs}>vs</span>
          <span className={styles.titleChip}>Ano</span>
        </div>

        <div
          className={styles.svgScrollWrap}
          tabIndex={0}
          role="region"
          aria-label="Gráfico interativo da trajetória tributária de 2025 a 2033"
        >
          <svg
            viewBox={`0 0 ${VIEW_W} ${VIEW_H}`}
            className={styles.plotSvg}
            role="img"
            aria-label={ariaSummary}
          >
            <g transform={`translate(${PAD_LEFT}, ${PAD_TOP})`} aria-hidden="true">
              {/* Top-left horizontal Y-axis chip (Cognition ExploitGym pattern) */}
              <g transform="translate(-52, -38)">
                <rect x="0" y="-13" width="186" height="26" className={styles.axisChipRect} />
                <text x="8" y="0" dy="0.35em" textAnchor="start" className={styles.axisChipText}>
                  Carga sobre preço líquido (%)
                </text>
              </g>

              {/* Bottom-right horizontal X-axis chip */}
              <g transform={`translate(${PLOT_W}, ${PLOT_H + 54})`}>
                <rect x="-106" y="-13" width="106" height="26" className={styles.axisChipRect} />
                <text x="-8" y="0" dy="0.35em" textAnchor="end" className={styles.axisChipText}>
                  Ano da operação
                </text>
              </g>

              {/* 2029-2032 dual-regime subtle backdrop band */}
              <rect
                x={x2029}
                y={0}
                width={x2032 - x2029}
                height={PLOT_H}
                className={styles.dualSpanBg}
              />
              <text
                x={(x2029 + x2032) / 2}
                y={13}
                textAnchor="middle"
                className={styles.regionLabel}
              >
                Regime duplo
              </text>

              {/* 2027 CBS cheia hairline marker */}
              <line x1={x2027} x2={x2027} y1={0} y2={PLOT_H} className={styles.markerRule} />
              <text x={x2027 + 4} y={13} textAnchor="start" className={styles.regionLabel}>
                CBS cheia
              </text>

              {/* Dotted horizontal gridlines + Y ticks */}
              {Y_TICKS.map((tick) => {
                const y = yForValue(tick);
                return (
                  <g key={tick}>
                    <line x1={-10} x2={PLOT_W + 8} y1={y} y2={y} className={styles.gridLine} />
                    <text x={-18} y={y} dy="0.32em" textAnchor="end" className={styles.tickText}>
                      {tick}%
                    </text>
                  </g>
                );
              })}

              {/* Dotted vertical gridlines + X ticks */}
              {years.map((yr, idx) => {
                const x = xForIndex(idx, years.length);
                const isMinor = idx % 2 === 1;
                const isActive = yr === activeYear;
                return (
                  <g key={yr}>
                    <line x1={x} x2={x} y1={0} y2={PLOT_H + 10} className={styles.gridLine} />
                    <text
                      x={x}
                      y={PLOT_H + 22}
                      dy="0.71em"
                      textAnchor="middle"
                      className={`${styles.tickText} ${isMinor && !isActive ? styles.tickMinor : ""} ${isActive ? styles.tickTextActive : ""}`}
                    >
                      {yr}
                    </text>
                  </g>
                );
              })}

              {/* Active year vertical crosshair */}
              <line x1={activeX} x2={activeX} y1={0} y2={PLOT_H} className={styles.focusGuide} />

              {/* Senate sensitivity bands (24,5% to 28,0%) */}
              {showBand && indSeries && (
                <polygon
                  points={makeBandPolygon(indSeries.points)}
                  className={styles.bandFillPrimary}
                />
              )}
              {showBand && srvSeries && (
                <polygon
                  points={makeBandPolygon(srvSeries.points)}
                  className={styles.bandFillSecondary}
                />
              )}
              {showBand && (
                <text
                  x={PLOT_W - 4}
                  y={scope === "focus" ? yForValue(28) - 10 : yForValue(45)}
                  textAnchor="end"
                  className={styles.bandCallout}
                >
                  Faixa do Senado em 2033 ({lowLabel} a {highLabel})
                </text>
              )}

              {/* Data lines + active-year knockout dots + direct right-edge Cognition badges */}
              {visibleSeries.map((series) => {
                const dimmed = hoveredSeriesId !== null && hoveredSeriesId !== series.id;
                const focusPt = series.points[activeIdx];
                const fx = activeX;
                const fy = focusPt ? yForValue(focusPt.pctVal) : 0;

                const endPt = series.points[series.points.length - 1];
                const endY = endPt ? yForValue(endPt.pctVal) : 0;
                const badgeY = badgePositions[series.id] ?? endY;
                const badgeText = `${series.shortName} ${series.deltaLabel}`;
                const badgeW = Math.max(96, badgeText.length * 6.4 + 12);
                const badgeX = PLOT_W + 10;

                return (
                  <g
                    key={series.id}
                    className={`${styles.seriesGroup} ${dimmed ? styles.seriesDimmed : ""}`}
                    onMouseEnter={() => setHoveredSeriesId(series.id)}
                    onMouseLeave={() => setHoveredSeriesId(null)}
                  >
                    <path
                      d={makePath(series.points)}
                      stroke={series.lineColor}
                      className={`${styles.seriesLine} ${!series.isPrimary ? styles.seriesLineSecondary : ""}`}
                    />

                    {/* Active-year knockout-halo marker */}
                    {focusPt && (
                      <g transform={`translate(${fx}, ${fy})`}>
                        <circle cx={0} cy={0} r={5.4} className={styles.dotHalo} />
                        <circle cx={0} cy={0} r={3.6} fill={series.lineColor} />
                      </g>
                    )}

                    {/* Subtle leader tick when badge nudges off endpoint */}
                    {Math.abs(badgeY - endY) > 2 && (
                      <line
                        x1={PLOT_W + 2}
                        y1={endY}
                        x2={badgeX - 1}
                        y2={badgeY}
                        stroke={series.lineColor}
                        strokeWidth={1}
                      />
                    )}

                    {/* Direct solid Cognition badge with #f7f6f5 knockout halo */}
                    <g transform={`translate(${badgeX}, ${badgeY})`}>
                      <rect
                        x={-1.6}
                        y={-9.6}
                        width={badgeW + 3.2}
                        height={19.2}
                        rx={2.5}
                        className={styles.badgeHalo}
                      />
                      <rect
                        x={0}
                        y={-8}
                        width={badgeW}
                        height={16}
                        fill={series.badgeFill}
                      />
                      <text x={6} y={0} dy="0.35em" textAnchor="start" className={styles.badgeText}>
                        {badgeText}
                      </text>
                    </g>
                  </g>
                );
              })}

              {/* Inline callout for temporary 2027 dip in Serviço TI */}
              {srv2027 && (
                <g pointerEvents="none">
                  <line
                    x1={x2027}
                    y1={srv2027Y + 6}
                    x2={x2027}
                    y2={srv2027Y + 14}
                    stroke="#2143b9"
                    strokeWidth={1}
                  />
                  <g transform={`translate(${x2027 - 6}, ${srv2027Y + 23})`}>
                    <rect x={-2} y={-10} width={164} height={20} rx={2.5} className={styles.calloutPillHalo} />
                    <rect x={0} y={-8.5} width={160} height={17} className={styles.calloutPillBg} />
                    <text x={8} y={0} dy="0.34em" textAnchor="start" className={styles.calloutPillText}>
                      Recuo temporário em 2027
                    </text>
                  </g>
                </g>
              )}

              {/* Invisible click/hover hit columns for fast year inspection */}
              {years.map((yr, idx) => {
                const colW = PLOT_W / (years.length - 1);
                const x = xForIndex(idx, years.length) - colW / 2;
                return (
                  <rect
                    key={yr}
                    x={Math.max(-8, x)}
                    y={0}
                    width={colW}
                    height={PLOT_H}
                    className={styles.hitCol}
                    onMouseEnter={() => setActiveYear(yr)}
                    onClick={() => setActiveYear(yr)}
                  />
                );
              })}
            </g>
          </svg>
        </div>

        {/* Crisp HTML legend (always legible down to 320px) */}
        <ul className={styles.legendRow} aria-label="Legenda dos setores">
          {visibleSeries.map((series) => (
            <li key={series.id} className={styles.legendItem}>
              <span
                className={styles.legendSwatch}
                style={{ backgroundColor: series.lineColor }}
                aria-hidden="true"
              />
              <span>
                <strong className={styles.legendStrong}>{series.shortName}</strong> · {series.endPctLabel} em 2033 (
                {series.deltaLabel})
              </span>
            </li>
          ))}
        </ul>
      </div>

      {/* Interactive keyboard year selector + aria-live BRL readout */}
      <div className={styles.inspector}>
        <div className={styles.yearRail} role="group" aria-label="Inspecionar ano da transição">
          <span className={styles.yearRailLabel}>Ano em foco</span>
          {years.map((yr) => (
            <button
              key={yr}
              type="button"
              className={`${styles.yearBtn} ${yr === activeYear ? styles.yearBtnActive : ""}`}
              aria-pressed={yr === activeYear}
              onClick={() => setActiveYear(yr)}
            >
              {yr}
            </button>
          ))}
        </div>

        <div className={styles.liveReadout} aria-live="polite">
          {visibleSeries.map((series) => {
            const pt = series.points[activeIdx];
            if (!pt) return null;
            const hasSpread = pt.lowAmountText !== pt.highAmountText;
            return (
              <div
                key={series.id}
                className={styles.readoutCard}
                style={{ borderLeftColor: series.lineColor }}
              >
                <div className={styles.readoutHead}>
                  <span className={styles.readoutName}>
                    {series.shortName} ({activeYear})
                  </span>
                  <span className={styles.readoutMono}>
                    {pt.amountText} · {pctPt(pt.pctVal)}
                  </span>
                </div>
                <span className={styles.readoutSub}>
                  Operação de {series.netText}
                  {showBand && hasSpread
                    ? ` · Senado (${lowLabel} a ${highLabel}): ${pt.lowAmountText} a ${pt.highAmountText}`
                    : ""}
                </span>
              </div>
            );
          })}
        </div>
      </div>

      <figcaption className={styles.footnote}>
        Fonte: motor contabench (public/data/presets.json e rate-sensitivity.json). Alíquotas pós-2026 são estimativas
        de referência (Nota Técnica da Fazenda e cenários contrafactuais do Senado), não lei definitiva. Exportação
        direta permanece em zero em todos os anos por imunidade. Simples Nacional fora do escopo.
      </figcaption>
    </figure>
  );
}
