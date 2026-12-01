"use client";

import Link from "next/link";
import { useCallback, useMemo, useState } from "react";
import { Logo } from "@/brand/somi/logo";
import {
  artifactManifest,
  brl,
  duelReplay,
  evalScorecard,
  evidenceData,
  pct,
  presetsData,
  rateSensitivityData,
} from "@/lib/data";
import type { DuelExample, EvalRow, PresetRow } from "@/lib/types";
import { ProofDagExplorer } from "@/modules/proof-dag";
import { ScenarioLab } from "@/modules/scenario-lab";
import { buildPresetCsv, csvFilename, downloadCsv } from "@/modules/time-machine/csv";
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
} from "@/modules/time-machine/selectors";
import { buildPresetXlsx, downloadXlsx, xlsxFilename } from "@/modules/time-machine/xlsx";
import { evaluateSide, truthTaxBrl } from "@/modules/duel/duelMath";
import styles from "./PlatformApp.module.css";

type NavView = "operacoes" | "revisao" | "tesouraria" | "auditoria";
type DecisionStatus = "approved" | "escalated";
type DecisionRecord = { status: DecisionStatus; at: string; amount: string };

const YEARS = [2025, 2026, 2027, 2028, 2029, 2030, 2031, 2032, 2033];
const SCHEDULES: Array<{ id: string; short: string }> = [
  { id: "cf_senate_24_5", short: "Baixo" },
  { id: "mf_nota_tecnica_est_26_5", short: "Base" },
  { id: "cf_senate_28_0", short: "Alto" },
];

const ARM_LABELS: Record<string, string> = {
  arm0_parametric: "Sem texto da lei",
  arm1b_oracle_statute: "Com texto da lei",
};

const NOT_COVERED_PT: Record<string, string> = {
  "legacy ICMS/ISS/PIS/COFINS/IPI": "ICMS, ISS, PIS, Cofins e IPI legados",
  "Simples Nacional DAS (LC 123 progressive formula, Fator R, sublimite)":
    "DAS do Simples Nacional (LC 123, Fator R e sublimite)",
  "credit appropriation (arts. 47, 57)": "apropriação de créditos (arts. 47 e 57)",
  "art. 348 cash waiver": "dispensa do art. 348",
  "ISS situs and withholding": "local de incidência e retenção do ISS",
  "post-2026 reference-rate correctness": "correção das alíquotas de referência pós-2026",
};

function splitTitle(label: string): string {
  return label.split(/\s+[—–]\s+/)[0] ?? label;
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

function cleanModel(id: string): string {
  return id.replace(/^opencode-go\//, "");
}

function intPt(n: number): string {
  return n.toLocaleString("pt-BR");
}

function tierOf(ex: DuelExample): string {
  const cur = (ex as unknown as { curation?: { tier?: string } }).curation;
  return cur?.tier ?? "primary";
}

function regimeLabel(regime: unknown): string {
  if (regime === "lucro_real") return "Lucro Real";
  if (regime === "lucro_presumido") return "Lucro Presumido";
  return String(regime ?? "n/d");
}

async function sha256Hex(buffer: ArrayBuffer): Promise<string> {
  const digest = await window.crypto.subtle.digest("SHA-256", buffer);
  return Array.from(new Uint8Array(digest))
    .map((b) => b.toString(16).padStart(2, "0"))
    .join("");
}

export function PlatformApp() {
  const baseScheduleId = String(presetsData.rate_schedule.schedule_id);
  const [view, setView] = useState<NavView>("operacoes");
  const [presetId, setPresetId] = useState<string>(presetsData.presets[0].id);
  const [year, setYear] = useState<number>(2027);
  const [scheduleId, setScheduleId] = useState<string>(baseScheduleId);

  // Ordered review queue (primary cases first, dev_T6_0007 at top)
  const queueExamples = useMemo(() => {
    const rank = (ex: DuelExample) => {
      if (ex.task_id === "dev_T6_0007") return 0;
      if (ex.task_id === "dev_T6_0000") return 1;
      return tierOf(ex) === "primary" ? 2 : 3;
    };
    return [...duelReplay.examples].sort((a, b) => rank(a) - rank(b));
  }, []);

  const [selectedTaskId, setSelectedTaskId] = useState<string>(queueExamples[0]?.task_id ?? "");
  const [ticketDecisions, setTicketDecisions] = useState<Record<string, DecisionRecord>>({});
  const [opDecisions, setOpDecisions] = useState<Record<string, DecisionRecord>>({});
  const [copiedId, setCopiedId] = useState<string | null>(null);

  // Web Crypto SHA-256 state
  const [shaState, setShaState] = useState<"idle" | "running" | "done" | "error">("idle");
  const [shaRows, setShaRows] = useState<Array<{ file: string; ok: boolean; actual: string | null }>>([]);
  const [shaError, setShaError] = useState<string | null>(null);

  const activeData =
    scheduleId === baseScheduleId
      ? presetsData
      : (rateSensitivityData.schedules[scheduleId] ?? presetsData);
  const isCounterfactual = scheduleId !== baseScheduleId;

  const preset = findPreset(activeData, presetId) ?? activeData.presets[0];
  const row = findRow(preset, year) ?? preset.rows[0];
  const baseRow2025 = findRow(preset, 2025);
  const era = eraInfoOf(row.answer.regime_era);
  const slices = composition(row);
  const maxSliceTotal = Math.max(1, slices.reduce((sum, s) => sum + s.cents, 0));
  const facts = presetFacts(preset);
  const gaps = proofGaps(preset, row);
  const cashDiffers = cashDiffersFromHighlighted(row);
  const estimated = usesEstimatedRates(row);
  const rfbChecked = isRfbChecked(row);

  const deltaVs2025 =
    baseRow2025 && row.year !== baseRow2025.year
      ? amountDelta(row, baseRow2025, "net_cash_payable_brl")
      : null;
  const relVs2025 = deltaVs2025
    ? formatRelativeChange(deltaVs2025.deltaCents, deltaVs2025.baselineCents)
    : null;

  // Sectoral benchmarks for KPI cards
  const industria = findPreset(activeData, "industria-moveis");
  const ind25 = industria ? findRow(industria, 2025) : undefined;
  const ind33 = industria ? findRow(industria, 2033) : undefined;
  const indDelta = ind25 && ind33 ? amountDelta(ind33, ind25, "net_cash_payable_brl") : null;
  const indRel = indDelta ? formatRelativeChange(indDelta.deltaCents, indDelta.baselineCents) : null;

  const servico = findPreset(activeData, "servico-tecnologia");
  const srv25 = servico ? findRow(servico, 2025) : undefined;
  const srv33 = servico ? findRow(servico, 2033) : undefined;
  const srvDelta = srv25 && srv33 ? amountDelta(srv33, srv25, "net_cash_payable_brl") : null;
  const srvRel = srvDelta ? formatRelativeChange(srvDelta.deltaCents, srvDelta.baselineCents) : null;

  const maxYearCents = useMemo(
    () =>
      Math.max(
        1,
        ...YEARS.map((y) => Math.max(0, toCentavos(findRow(preset, y)?.answer.net_cash_payable_brl ?? "0") ?? 0)),
      ),
    [preset],
  );

  // Queue metrics
  const pendingCount = queueExamples.length - Object.keys(ticketDecisions).length;
  const activeTicket = queueExamples.find((e) => e.task_id === selectedTaskId) ?? queueExamples[0];
  const activeTruth = activeTicket ? truthTaxBrl(activeTicket) : null;
  const closedEval = activeTicket ? evaluateSide(activeTicket.closed_book, activeTruth, 5) : null;
  const statuteEval = activeTicket ? evaluateSide(activeTicket.oracle_statute, activeTruth, 5) : null;

  const opKey = `${preset.id}:${row.year}:${scheduleId}`;
  const currentOpDecision = opDecisions[opKey] ?? null;

  const recordOpDecision = (status: DecisionStatus) => {
    setOpDecisions((prev) => ({
      ...prev,
      [opKey]: {
        status,
        at: new Date().toISOString().replace(/\.\d+Z$/, "Z"),
        amount: formatBrl(row.answer.net_cash_payable_brl),
      },
    }));
  };

  const recordTicketDecision = (taskId: string, status: DecisionStatus, amount: string) => {
    setCopiedId(null);
    setTicketDecisions((prev) => ({
      ...prev,
      [taskId]: { status, at: new Date().toISOString().replace(/\.\d+Z$/, "Z"), amount },
    }));
  };

  const copyTicketReceipt = (taskId: string, rec: DecisionRecord) => {
    const text = [
      `Somi Fiscal — Registro local de revisão fiscal`,
      `Ticket: ${taskId} | Motor contabench @ ${presetsData.engine.commit.slice(0, 12)}`,
      `Referência determinística: ${rec.amount}`,
      `Decisão: ${rec.status === "approved" ? "Aprovado com referência do motor" : "Escalado para contador"}`,
      `Horário UTC: ${rec.at}`,
    ].join("\n");
    if (typeof navigator !== "undefined" && navigator.clipboard?.writeText) {
      navigator.clipboard.writeText(text).then(
        () => setCopiedId(taskId),
        () => setCopiedId(null),
      );
    }
  };

  const pinnedManifestEntries = useMemo(() => {
    const list: Array<[string, string]> = [];
    for (const [name, meta] of Object.entries(artifactManifest.artifacts)) list.push([name, meta.sha256]);
    for (const [name, meta] of Object.entries(artifactManifest.supplementary_artifacts ?? {})) {
      list.push([name, meta.sha256]);
    }
    return list.sort(([a], [b]) => a.localeCompare(b));
  }, []);

  const runShaCheck = useCallback(async () => {
    if (typeof window === "undefined" || !window.crypto?.subtle) {
      setShaState("error");
      setShaError("Web Crypto indisponível neste navegador. Use python3 submission/verify_hashes.py.");
      return;
    }
    setShaState("running");
    setShaError(null);
    try {
      const checked: Array<{ file: string; ok: boolean; actual: string | null }> = [];
      for (const [file, expected] of pinnedManifestEntries) {
        const res = await fetch(`/data/${file}`, { cache: "no-store" });
        if (!res.ok) {
          checked.push({ file, ok: false, actual: null });
          continue;
        }
        const actual = await sha256Hex(await res.arrayBuffer());
        checked.push({ file, ok: actual === expected, actual });
      }
      setShaRows(checked);
      setShaState("done");
    } catch {
      setShaState("error");
      setShaError("Sem rede para buscar /data/*.json. A plataforma segue 100% funcional offline.");
    }
  }, [pinnedManifestEntries]);

  const scorecardRows = useMemo(() => {
    const seen = new Set<string>();
    const picked: EvalRow[] = [];
    for (const r of evalScorecard.rows) {
      if (r.seed !== 0) continue;
      const key = `${r.model_id}|${r.split}|${r.arm}`;
      if (seen.has(key)) continue;
      seen.add(key);
      picked.push(r);
    }
    return picked;
  }, []);

  const rfb = evidenceData.rfb_receipt;
  const negControl = (rfb.negative_control ?? {}) as { discrepancies?: number; n_compared?: number };
  const shaOkCount = shaRows.filter((r) => r.ok).length;

  return (
    <div className={styles.shell}>
      {/* Left SaaS Sidebar */}
      <aside className={styles.sidebar} aria-label="Navegação da plataforma Somi Fiscal">
        <div className={styles.sideTop}>
          <Link href="/" className={styles.brand}>
            <Logo label="Somi" className={styles.brandLockup} />
            <span className={styles.brandTag}>Fiscal</span>
          </Link>

          <div className={styles.orgCard}>
            <span className={styles.orgEyebrow}>AMBIENTE DEMONSTRATIVO</span>
            <strong>Grupo Sintético BR</strong>
            <span className={styles.orgSub}>Lucro Real e Presumido · 5 operações</span>
          </div>

          <nav className={styles.nav} aria-label="Módulos da plataforma">
            <button
              type="button"
              data-testid="nav-operacoes"
              aria-current={view === "operacoes" ? "page" : undefined}
              className={view === "operacoes" ? `${styles.navBtn} ${styles.navBtnActive}` : styles.navBtn}
              onClick={() => setView("operacoes")}
            >
              <span>Carteira e Operações</span>
              <span className={styles.navBadge}>{activeData.presets.length}</span>
            </button>

            <button
              type="button"
              data-testid="nav-revisao"
              aria-current={view === "revisao" ? "page" : undefined}
              className={view === "revisao" ? `${styles.navBtn} ${styles.navBtnActive}` : styles.navBtn}
              onClick={() => setView("revisao")}
            >
              <span>Fila de Revisão IA</span>
              <span
                data-testid="queue-pending-badge"
                className={pendingCount > 0 ? `${styles.navBadge} ${styles.navBadgeAlert}` : styles.navBadge}
              >
                {pendingCount}
              </span>
            </button>

            <button
              type="button"
              data-testid="nav-tesouraria"
              aria-current={view === "tesouraria" ? "page" : undefined}
              className={view === "tesouraria" ? `${styles.navBtn} ${styles.navBtnActive}` : styles.navBtn}
              onClick={() => setView("tesouraria")}
            >
              <span>Tesouraria e Caixa</span>
              <span className={styles.navBadge}>Hipótese</span>
            </button>

            <button
              type="button"
              data-testid="nav-auditoria"
              aria-current={view === "auditoria" ? "page" : undefined}
              className={view === "auditoria" ? `${styles.navBtn} ${styles.navBtnActive}` : styles.navBtn}
              onClick={() => setView("auditoria")}
            >
              <span>Auditoria e Prova RFB</span>
              <span className={styles.navBadge}>SHA-256</span>
            </button>
          </nav>
        </div>

        <div className={styles.sideFoot}>
          <div className={styles.engineStatus}>
            <span className={styles.statusDot} aria-hidden="true" />
            <span>
              Motor <code>contabench</code>{" "}
              <span className={styles.mono}>{presetsData.engine.commit.slice(0, 8)}</span>
            </span>
          </div>
          <p className={styles.sideNote}>
            Simulação com dados sintéticos. Simples Nacional não coberto. Não constitui parecer fiscal.
          </p>
          <Link href="/" className={styles.backLink}>
            ← Voltar para a apresentação
          </Link>
        </div>
      </aside>

      {/* Main Workspace Area */}
      <div className={styles.workspace}>
        {/* Sticky Top Command Bar */}
        <header className={styles.topbar}>
          <div className={styles.topTitle}>
            <h1>
              {view === "operacoes" && "Carteira de Operações 2025–2033"}
              {view === "revisao" && "Fila de Revisão Fiscal (IA vs. Motor)"}
              {view === "tesouraria" && "Tesouraria e Split Payment (Hipótese)"}
              {view === "auditoria" && "Centro de Auditoria e Integridade"}
            </h1>
            <span className={styles.topSub}>
              {view === "operacoes" && `Competência ${year} · ${era.label} · ${isCounterfactual ? "Cenário Senado contrafactual" : "Cenário base MF"}`}
              {view === "revisao" && `Execuções reais gravadas (${cleanModel(duelReplay.model_id)}) auditadas contra o motor determinístico`}
              {view === "tesouraria" && `Base ativa: ${splitTitle(preset.label)} (${year}) · LC 214/2025, arts. 31 a 35`}
              {view === "auditoria" && `Paridade RFB ${rfb.rfb_db_version.version} + verificador criptográfico + preprint Zenodo`}
            </span>
          </div>

          <div className={styles.topControls}>
            {(view === "operacoes" || view === "tesouraria") && (
              <>
                <div className={styles.segGroup} role="group" aria-label="Cenário de alíquota de referência">
                  {SCHEDULES.map((s) => {
                    const raw = rateSensitivityData.total_reference_rates[s.id];
                    const active = scheduleId === s.id;
                    return (
                      <button
                        key={s.id}
                        type="button"
                        data-testid={`app-schedule-${s.id}`}
                        aria-pressed={active}
                        className={active ? `${styles.segBtn} ${styles.segBtnOn}` : styles.segBtn}
                        onClick={() => setScheduleId(s.id)}
                      >
                        {raw ? pct(Number(raw)) : s.short}
                      </button>
                    );
                  })}
                </div>

                <label className={styles.yearSelectWrap}>
                  <span className="sr-only">Ano fiscal</span>
                  <select
                    aria-label="Ano fiscal"
                    data-testid="app-year-select"
                    value={year}
                    onChange={(e) => setYear(Number(e.target.value))}
                  >
                    {YEARS.map((y) => (
                      <option key={y} value={y}>
                        Ano {y}
                      </option>
                    ))}
                  </select>
                </label>

                <button
                  type="button"
                  data-testid="app-export-csv"
                  className={styles.actionBtn}
                  onClick={() => downloadCsv(csvFilename(preset), buildPresetCsv(preset, activeData))}
                >
                  CSV
                </button>
                <button
                  type="button"
                  data-testid="app-export-xlsx"
                  className={styles.actionBtn}
                  onClick={() => downloadXlsx(xlsxFilename(preset), buildPresetXlsx(preset, activeData))}
                >
                  XLSX
                </button>
              </>
            )}
          </div>
        </header>

        <main className={styles.content}>
          {/* VIEW 1: CARTEIRA E OPERAÇÕES */}
          {view === "operacoes" && (
            <>
              <section className={styles.kpiGrid} aria-label="Indicadores principais">
                <article className={styles.kpiCard} data-testid="kpi-ativa">
                  <span className={styles.kpiLabel}>OPER. ATIVA ({year})</span>
                  <strong className={styles.kpiVal}>{formatBrl(row.answer.net_cash_payable_brl)}</strong>
                  <span className={styles.kpiMeta}>
                    {splitTitle(preset.label)} · {relVs2025 ? `${relVs2025} vs 2025` : "Ano-base 2025"}
                  </span>
                </article>

                <article className={styles.kpiCard} data-testid="kpi-industria">
                  <span className={styles.kpiLabel}>CHOQUE INDÚSTRIA (2025 → 2033)</span>
                  <strong className={`${styles.kpiVal} ${styles.textOk}`}>{indRel ?? "n/d"}</strong>
                  <span className={styles.kpiMeta}>
                    {ind25 ? formatBrl(ind25.answer.net_cash_payable_brl) : "n/d"} →{" "}
                    {ind33 ? formatBrl(ind33.answer.net_cash_payable_brl) : "n/d"}
                  </span>
                </article>

                <article className={styles.kpiCard} data-testid="kpi-servico">
                  <span className={styles.kpiLabel}>CHOQUE SERVIÇO TI (2025 → 2033)</span>
                  <strong className={`${styles.kpiVal} ${styles.textDanger}`}>{srvRel ?? "n/d"}</strong>
                  <span className={styles.kpiMeta}>
                    {srv25 ? formatBrl(srv25.answer.net_cash_payable_brl) : "n/d"} →{" "}
                    {srv33 ? formatBrl(srv33.answer.net_cash_payable_brl) : "n/d"}
                  </span>
                </article>

                <button
                  type="button"
                  className={`${styles.kpiCard} ${styles.kpiCardAction}`}
                  onClick={() => setView("revisao")}
                >
                  <span className={styles.kpiLabel}>FILA DE REVISÃO IA</span>
                  <strong className={styles.kpiVal}>{pendingCount} pendentes</strong>
                  <span className={styles.kpiMeta}>Abrir divergências gravadas →</span>
                </button>
              </section>

              <div className={styles.splitMain}>
                {/* Left Column: Real Ramp-style Operations Ledger + 9-Year Trajectory */}
                <div className={styles.leftStack}>
                  <section className={styles.panel} aria-label="Tabela de operações sintéticas">
                    <div className={styles.panelHead}>
                      <div>
                        <h2>Carteira monitorada ({year})</h2>
                        <p>Clique em qualquer operação para inspecionar a árvore de prova e os artigos de lei.</p>
                      </div>
                      <span className={styles.chip}>{era.short}</span>
                    </div>

                    <div className={styles.tableWrap}>
                      <table className={styles.ledgerTable}>
                        <thead>
                          <tr>
                            <th scope="col">Operação sintética</th>
                            <th scope="col">Regime</th>
                            <th scope="col" className={styles.num}>Base</th>
                            <th scope="col" className={styles.num}>Débito {year}</th>
                            <th scope="col" className={styles.num}>vs 2025</th>
                            <th scope="col">Cobertura</th>
                          </tr>
                        </thead>
                        <tbody>
                          {activeData.presets.map((p) => {
                            const rNow = findRow(p, year);
                            const r25 = findRow(p, 2025);
                            const d = rNow && r25 && year !== 2025 ? amountDelta(rNow, r25, "net_cash_payable_brl") : null;
                            const rel = d ? formatRelativeChange(d.deltaCents, d.baselineCents) : null;
                            const checked = rNow ? isRfbChecked(rNow) : false;
                            const active = p.id === preset.id;
                            const decision = opDecisions[`${p.id}:${year}:${scheduleId}`];
                            return (
                              <tr
                                key={p.id}
                                data-testid={`ledger-row-${p.id}`}
                                className={active ? styles.rowActive : undefined}
                                onClick={() => setPresetId(p.id)}
                              >
                                <td>
                                  <button type="button" className={styles.rowBtn} onClick={() => setPresetId(p.id)}>
                                    <strong>{splitTitle(p.label)}</strong>
                                    <span>{p.operation}</span>
                                  </button>
                                </td>
                                <td className={styles.muted}>{regimeLabel(p.facts.regime)}</td>
                                <td className={styles.num}>{formatBrl(String(p.facts.net_price_ex_tax_brl ?? "0"))}</td>
                                <td className={`${styles.num} ${styles.strong}`}>
                                  {rNow ? formatBrl(rNow.answer.net_cash_payable_brl) : "n/d"}
                                </td>
                                <td className={styles.num}>
                                  {rel ? (
                                    <span className={d && d.deltaCents > 0 ? styles.pillUp : styles.pillDown}>{rel}</span>
                                  ) : (
                                    <span className={styles.muted}>—</span>
                                  )}
                                </td>
                                <td>
                                  {decision ? (
                                    <span className={decision.status === "approved" ? styles.badgeOk : styles.badgeWarn}>
                                      {decision.status === "approved" ? "Aprovado" : "Escalado"}
                                    </span>
                                  ) : (
                                    <span className={checked ? styles.badgeOk : styles.badgeNeutral}>
                                      {checked ? "Conferido RFB" : "Modelo próprio"}
                                    </span>
                                  )}
                                </td>
                              </tr>
                            );
                          })}
                        </tbody>
                      </table>
                    </div>
                  </section>

                  {/* 9-Year Interactive Bar Chart */}
                  <section className={styles.panel} aria-label="Curva de transição 2025 a 2033">
                    <div className={styles.panelHead}>
                      <div>
                        <h2>Curva 2025 → 2033 · {splitTitle(preset.label)}</h2>
                        <p>Clique em um ano para alterar a competência de toda a carteira.</p>
                      </div>
                      <span className={styles.chip}>
                        {estimated ? "Alíquota estimada" : "Alíquota estatutária"}
                      </span>
                    </div>

                    <div className={styles.bars} role="tablist" aria-label="Selecionar ano da carteira">
                      {YEARS.map((y) => {
                        const r = findRow(preset, y);
                        const cents = Math.max(0, toCentavos(r?.answer.net_cash_payable_brl ?? "0") ?? 0);
                        const h = cents === 0 ? 4 : Math.max(12, Math.round((cents / maxYearCents) * 100));
                        const active = y === year;
                        return (
                          <button
                            key={y}
                            type="button"
                            role="tab"
                            aria-selected={active}
                            data-testid={`app-year-${y}`}
                            className={active ? `${styles.barCol} ${styles.barColOn}` : styles.barCol}
                            onClick={() => setYear(y)}
                          >
                            <span className={styles.barVal}>{r ? compactMoney(r.answer.net_cash_payable_brl) : "n/d"}</span>
                            <span className={styles.barTrack} aria-hidden="true">
                              <span className={styles.barFill} style={{ height: `${h}%` }} />
                            </span>
                            <span className={styles.barYr}>{y}</span>
                          </button>
                        );
                      })}
                    </div>
                  </section>
                </div>

                {/* Right Column: Ramp-style Persistent Slide-Over Tax & Proof Inspector */}
                <aside className={styles.inspector} data-testid="app-inspector" aria-label="Inspetor da operação selecionada">
                  <div className={styles.inspectorHead}>
                    <div>
                      <span className={styles.inspectorEyebrow}>INSPETOR FISCAL · DATA-BASE {row.as_of}</span>
                      <h2>{splitTitle(preset.label)}</h2>
                    </div>
                    <span className={rfbChecked ? styles.badgeOk : styles.badgeNeutral}>
                      {row.coverage.cbs_ibs_is_arithmetic}
                    </span>
                  </div>

                  <div className={styles.inspectorMetric} data-testid="inspector-amount">
                    <span>Valor a recolher pelo motor (débito bruto)</span>
                    <strong>{formatBrl(row.answer.net_cash_payable_brl)}</strong>
                    <div className={styles.miniPair}>
                      <div>
                        <span>Destacado na nota</span>
                        <b>{formatBrl(row.answer.highlighted_tax_brl)}</b>
                      </div>
                      <div>
                        <span>Total da nota</span>
                        <b>{formatBrl(row.answer.total_invoice_brl)}</b>
                      </div>
                    </div>
                  </div>

                  {slices.length > 0 ? (
                    <div className={styles.compBox}>
                      <div className={styles.compBar} aria-hidden="true">
                        {slices
                          .filter((s) => s.cents > 0)
                          .map((s) => (
                            <span
                              key={s.field}
                              className={`${styles.slice} ${styles[`slice_${s.field}`]}`}
                              style={{ width: `${Math.max(2, (s.cents / maxSliceTotal) * 100)}%` }}
                            />
                          ))}
                      </div>
                      <ul className={styles.compLegend}>
                        {slices
                          .filter((s) => s.cents > 0)
                          .map((s) => (
                            <li key={s.field}>
                              <span className={`${styles.dot} ${styles[`slice_${s.field}`]}`} aria-hidden="true" />
                              <span>{COMPOSITION_LABELS[s.field]}</span>
                              <strong>{formatCentavos(s.cents)}</strong>
                            </li>
                          ))}
                      </ul>
                    </div>
                  ) : (
                    <p className={styles.noteBox}>Operação desonerada: total destacado de R$ 0,00 em {row.year}.</p>
                  )}

                  {cashDiffers && (
                    <p className={styles.noteBox}>
                      <strong>Dispensa de recolhimento em 2026 (LC 214/2025, art. 348):</strong> CBS/IBS destacados na nota sem desembolso adicional no cenário do motor.
                    </p>
                  )}
                  {gaps && gaps.unprovenLegacyCents !== null && gaps.unprovenLegacyCents !== 0 && (
                    <p className={styles.noteBox}>
                      <strong>Lacuna no DAG:</strong> {formatCentavos(Math.abs(gaps.unprovenLegacyCents))} de tributo legado (IPI) sem nó individual listado.
                    </p>
                  )}
                  {gaps && gaps.componentGapCents !== null && gaps.componentGapCents !== 0 && (
                    <p className={styles.noteBox}>
                      <strong>Arredondamento:</strong> diferença de {formatCentavos(gaps.componentGapCents, { signed: true })} entre soma dos componentes e total da nota.
                    </p>
                  )}

                  {/* Quick human workflow right inside the inspector */}
                  <div className={styles.inspectorActions}>
                    <button
                      type="button"
                      data-testid="inspector-approve"
                      className={
                        currentOpDecision?.status === "approved"
                          ? `${styles.btnPrimary} ${styles.btnFull}`
                          : `${styles.btnSecondary} ${styles.btnFull}`
                      }
                      onClick={() => recordOpDecision("approved")}
                    >
                      {currentOpDecision?.status === "approved" ? "Apuração aprovada ✓" : "Aprovar apuração"}
                    </button>
                    <button
                      type="button"
                      data-testid="inspector-escalate"
                      className={
                        currentOpDecision?.status === "escalated"
                          ? `${styles.btnWarn} ${styles.btnFull}`
                          : `${styles.btnSecondary} ${styles.btnFull}`
                      }
                      onClick={() => recordOpDecision("escalated")}
                    >
                      {currentOpDecision?.status === "escalated" ? "Escalado para contador" : "Escalar contador"}
                    </button>
                  </div>

                  <div className={styles.inspectorSection}>
                    <h3>Parâmetros da operação</h3>
                    <dl className={styles.kvList}>
                      {facts.map((f) => (
                        <div key={f.label}>
                          <dt>{f.label}</dt>
                          <dd>{f.value}</dd>
                        </div>
                      ))}
                    </dl>
                  </div>

                  <div className={styles.inspectorSection} data-testid="inspector-proof">
                    <h3>Árvore de prova ({row.proof_dag.length} passos)</h3>
                    <ProofDagExplorer
                      steps={row.proof_dag}
                      coverage={row.coverage}
                      title="Árvore de prova citável"
                      contextLabel={`${splitTitle(preset.label)} (${row.year})`}
                      headingLevel={4}
                    />
                  </div>
                </aside>
              </div>
            </>
          )}

          {/* VIEW 2: FILA DE REVISÃO FISCAL (AI-VS-ENGINE INBOX) */}
          {view === "revisao" && activeTicket && (
            <div className={styles.inboxLayout} data-testid="review-inbox">
              {/* Left Queue */}
              <aside className={styles.inboxList} aria-label="Lista de casos gravados para revisão">
                <div className={styles.inboxListHead}>
                  <strong>{queueExamples.length} casos gravados</strong>
                  <span>{pendingCount} pendentes</span>
                </div>
                <ul className={styles.ticketUl}>
                  {queueExamples.map((ex) => {
                    const truth = truthTaxBrl(ex);
                    const closed = evaluateSide(ex.closed_book, truth, 5);
                    const stat = evaluateSide(ex.oracle_statute, truth, 5);
                    const active = ex.task_id === activeTicket.task_id;
                    const dec = ticketDecisions[ex.task_id];
                    const hasStatuteErr = stat.errorCentavos !== null && stat.errorCentavos !== 0;
                    const hasClosedErr = closed.errorCentavos !== null && closed.errorCentavos !== 0;
                    return (
                      <li key={ex.task_id}>
                        <button
                          type="button"
                          data-testid={`ticket-${ex.task_id}`}
                          aria-pressed={active}
                          className={active ? `${styles.ticketBtn} ${styles.ticketBtnOn}` : styles.ticketBtn}
                          onClick={() => setSelectedTaskId(ex.task_id)}
                        >
                          <div className={styles.ticketTop}>
                            <code>{ex.task_id}</code>
                            {dec ? (
                              <span className={dec.status === "approved" ? styles.badgeOk : styles.badgeWarn}>
                                {dec.status === "approved" ? "Aprovado" : "Escalado"}
                              </span>
                            ) : hasStatuteErr ? (
                              <span className={styles.badgeDanger}>Erro c/ lei</span>
                            ) : hasClosedErr ? (
                              <span className={styles.badgeWarn}>Erro s/ lei</span>
                            ) : (
                              <span className={styles.badgeNeutral}>Exato</span>
                            )}
                          </div>
                          <div className={styles.ticketMid}>
                            <span>{ex.as_of}</span>
                            <strong>{formatBrl(truth)}</strong>
                          </div>
                          <div className={styles.ticketFoot}>
                            <span>
                              Sem lei:{" "}
                              {closed.errorCentavos === null
                                ? "ilegível"
                                : closed.errorCentavos === 0
                                  ? "exato"
                                  : formatCentavos(closed.errorCentavos, { signed: true })}
                            </span>
                          </div>
                        </button>
                      </li>
                    );
                  })}
                </ul>
              </aside>

              {/* Right Audit Workbench */}
              <section className={styles.workbench} aria-label="Mesa de auditoria do caso selecionado">
                <div className={styles.workHead}>
                  <div>
                    <span className={styles.inspectorEyebrow}>
                      REPLAY GRAVADO · {cleanModel(duelReplay.model_id)} · {activeTicket.family}
                    </span>
                    <h2>
                      Caso <code>{activeTicket.task_id}</code> · data-base {activeTicket.as_of}
                    </h2>
                    <p>
                      Valor da operação: <strong>{formatBrl(activeTicket.transaction_value_brl)}</strong> · Execução gravada em <code>{duelReplay.split}</code> (não é chamada ao vivo).
                    </p>
                  </div>
                  <div className={styles.workBtns}>
                    <button
                      type="button"
                      data-testid="inbox-approve"
                      className={
                        ticketDecisions[activeTicket.task_id]?.status === "approved"
                          ? styles.btnPrimary
                          : styles.btnSecondary
                      }
                      onClick={() => recordTicketDecision(activeTicket.task_id, "approved", formatBrl(activeTruth))}
                    >
                      Aprovar referência do motor
                    </button>
                    <button
                      type="button"
                      data-testid="inbox-escalate"
                      className={
                        ticketDecisions[activeTicket.task_id]?.status === "escalated"
                          ? styles.btnWarn
                          : styles.btnSecondary
                      }
                      onClick={() => recordTicketDecision(activeTicket.task_id, "escalated", formatBrl(activeTruth))}
                    >
                      Escalar para contador
                    </button>
                  </div>
                </div>

                {ticketDecisions[activeTicket.task_id] && (
                  <div className={styles.receiptBanner} role="status" data-testid="inbox-receipt">
                    <span>
                      <strong>
                        {ticketDecisions[activeTicket.task_id].status === "approved"
                          ? "Aprovado com referência do motor"
                          : "Escalado para contador"}
                      </strong>{" "}
                      · {activeTicket.task_id} · {ticketDecisions[activeTicket.task_id].amount} ·{" "}
                      <span className={styles.mono}>{ticketDecisions[activeTicket.task_id].at}</span>
                    </span>
                    <button
                      type="button"
                      className={styles.actionBtn}
                      onClick={() => copyTicketReceipt(activeTicket.task_id, ticketDecisions[activeTicket.task_id])}
                    >
                      {copiedId === activeTicket.task_id ? "Copiado" : "Copiar registro"}
                    </button>
                  </div>
                )}

                <div className={styles.compare3}>
                  <article className={`${styles.compareCard} ${styles.compareEngine}`} data-testid="compare-engine">
                    <span className={styles.compareTag}>MOTOR DETERMINÍSTICO (CONTABENCH)</span>
                    <strong>{formatBrl(activeTruth)}</strong>
                    <p>Referência exata com {activeTicket.proof_dag.length} passos citáveis na árvore de prova.</p>
                  </article>

                  <article className={styles.compareCard} data-testid="compare-closed">
                    <span className={styles.compareTag}>MODELO SEM TEXTO DA LEI</span>
                    <strong>
                      {activeTicket.closed_book.parsed_ok
                        ? formatBrl(activeTicket.closed_book.predicted_tax_brl)
                        : "Saída ilegível"}
                    </strong>
                    <p className={closedEval && closedEval.errorCentavos !== 0 ? styles.textDanger : styles.textOk}>
                      {closedEval?.errorCentavos === null
                        ? "Falha de parse (não produziu valor válido)"
                        : closedEval?.errorCentavos === 0
                          ? "Exato ao centavo (R$ 0,00)"
                          : `Erro: ${formatCentavos(closedEval?.errorCentavos ?? 0, { signed: true })}`}
                    </p>
                  </article>

                  <article className={styles.compareCard} data-testid="compare-statute">
                    <span className={styles.compareTag}>MODELO COM TEXTO INTEGRAL DA LEI</span>
                    <strong>
                      {activeTicket.oracle_statute.parsed_ok
                        ? formatBrl(activeTicket.oracle_statute.predicted_tax_brl)
                        : "Saída ilegível"}
                    </strong>
                    <p className={statuteEval && statuteEval.errorCentavos !== 0 ? styles.textDanger : styles.textOk}>
                      {statuteEval?.errorCentavos === null
                        ? "Falha de parse"
                        : statuteEval?.errorCentavos === 0
                          ? "Exato ao centavo (R$ 0,00)"
                          : `Erro: ${formatCentavos(statuteEval?.errorCentavos ?? 0, { signed: true })}`}
                    </p>
                  </article>
                </div>

                <div className={styles.workDetails}>
                  <h3>Árvore de prova do motor ({activeTicket.proof_dag.length} passos)</h3>
                  <ol className={styles.proofList}>
                    {activeTicket.proof_dag.map((step, idx) => (
                      <li key={`${step.rule_id}-${idx}`}>
                        <div className={styles.proofTop}>
                          <strong>{step.citation}</strong>
                          <code>{step.rule_id}</code>
                        </div>
                        <div className={styles.proofFormula}>{step.formula}</div>
                      </li>
                    ))}
                  </ol>
                </div>

                <details className={styles.workDrawer}>
                  <summary>Ver enunciado original da tarefa e hash SHA-256 dos prompts</summary>
                  <pre className={styles.rawPre}>{activeTicket.prompt_pt}</pre>
                  <p className={styles.hashLine}>
                    Sem lei: <code>{activeTicket.closed_book.prompt_sha256}</code> · Com lei:{" "}
                    <code>{activeTicket.oracle_statute.prompt_sha256}</code>
                  </p>
                </details>
              </section>
            </div>
          )}

          {/* VIEW 3: TESOURARIA & SPLIT PAYMENT */}
          {view === "tesouraria" && (
            <div className={styles.singleCol}>
              <div className={styles.panel}>
                <div className={styles.panelHead}>
                  <div>
                    <h2>Simulador hipotético de impacto no caixa</h2>
                    <p>
                      Conectado à operação ativa <strong>{splitTitle(preset.label)} ({year})</strong> ({formatBrl(row.answer.net_cash_payable_brl)}). Split payment está previsto na LC 214/2025, arts. 31 a 35, mas depende de ato conjunto do CGIBS e da Receita; não está em vigor.
                    </p>
                  </div>
                </div>
                <ScenarioLab
                  taxDueBrl={row.answer.net_cash_payable_brl}
                  baseSourceLabel={`${splitTitle(preset.label)} (${year})`}
                />
              </div>
            </div>
          )}

          {/* VIEW 4: AUDITORIA & PROVA RFB */}
          {view === "auditoria" && (
            <div className={styles.singleCol}>
              <div className={styles.auditCards}>
                <article className={`${styles.auditCard} ${styles.auditCardDark}`} data-testid="audit-rfb">
                  <span>PARIDADE RECEITA FEDERAL ({rfb.rfb_db_version.version})</span>
                  <strong>
                    {intPt(rfb.n_compared)} / {intPt(rfb.n_vectors)}
                  </strong>
                  <p>
                    {intPt(rfb.n_discrepancies)} divergências a {brl(rfb.tolerance_brl)} em{" "}
                    {rfb.fields_compared.join(", ")}.
                  </p>
                </article>

                <article className={styles.auditCard} data-testid="audit-neg">
                  <span>CONTROLE NEGATIVO (HALF-UP)</span>
                  <strong>
                    {negControl.discrepancies ?? "n/d"} / {negControl.n_compared ?? "n/d"}
                  </strong>
                  <p>Mutação proposital de arredondamento acusou divergências reais na conferência.</p>
                </article>

                <article className={styles.auditCard} data-testid="audit-zenodo">
                  <span>PREPRINT COMPLEMENTAR (ZENODO SPED)</span>
                  <strong>54 / 54</strong>
                  <p>
                    Leitor sem loop + regras venceu agente híbrido em 54 de 54 mundos (0 derrotas).{" "}
                    <a href="https://doi.org/10.5281/zenodo.24697525" target="_blank" rel="noopener noreferrer">
                      Ler preprint ↗
                    </a>
                  </p>
                </article>
              </div>

              {/* Live Web Crypto Verifier */}
              <section className={styles.panel} data-testid="app-sha256-panel">
                <div className={styles.panelHead}>
                  <div>
                    <h2>Verificador criptográfico Web Crypto SHA-256</h2>
                    <p>
                      {shaState === "done"
                        ? `${shaOkCount} de ${shaRows.length} arquivos íntegros — recomputados agora no navegador.`
                        : shaState === "error"
                          ? shaError
                          : `Recompute o SHA-256 dos ${pinnedManifestEntries.length} arquivos servidos em /data/ contra o manifesto do build.`}
                    </p>
                  </div>
                  <button
                    type="button"
                    data-testid="app-verify-sha256"
                    className={styles.btnPrimary}
                    onClick={runShaCheck}
                    disabled={shaState === "running"}
                  >
                    {shaState === "running" ? "Verificando..." : "Verificar SHA-256 agora"}
                  </button>
                </div>

                {shaState === "done" && (
                  <ul className={styles.shaGrid}>
                    {shaRows.map((item) => (
                      <li key={item.file}>
                        <span className={item.ok ? styles.badgeOk : styles.badgeDanger}>{item.ok ? "OK" : "DIF"}</span>
                        <code>{item.file}</code>
                        <span className={styles.mono}>{item.actual?.slice(0, 14) ?? "erro"}…</span>
                      </li>
                    ))}
                  </ul>
                )}
              </section>

              {/* 3-Model Pilot Scorecard + Not Covered */}
              <div className={styles.auditSplit}>
                <section className={styles.panel}>
                  <div className={styles.panelHead}>
                    <div>
                      <h2>Scorecard gravado dos 3 modelos (piloto)</h2>
                      <p>Splits dev e val_cal (test_frozen intocado). Métrica primária: acerto ao centavo.</p>
                    </div>
                  </div>
                  <div className={styles.tableWrap}>
                    <table className={styles.ledgerTable}>
                      <thead>
                        <tr>
                          <th scope="col">Modelo</th>
                          <th scope="col">Braço</th>
                          <th scope="col" className={styles.num}>Ao centavo</th>
                          <th scope="col" className={styles.num}>±R$ 0,05</th>
                        </tr>
                      </thead>
                      <tbody>
                        {scorecardRows.map((r) => (
                          <tr key={r.artifact}>
                            <td className={styles.mono}>{cleanModel(r.model_id)}</td>
                            <td>{ARM_LABELS[r.arm] ?? r.arm}</td>
                            <td className={`${styles.num} ${styles.strong}`}>{pct(r.centavo_accuracy)}</td>
                            <td className={styles.num}>{pct(r.exact_accuracy)}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </section>

                <section className={styles.panel}>
                  <div className={styles.panelHead}>
                    <div>
                      <h2>O que fica fora do recibo RFB</h2>
                      <p>Fronteira explícita de auditoria declarada em todas as telas.</p>
                    </div>
                  </div>
                  <ul className={styles.plainBullets}>
                    {rfb.not_covered.map((item) => (
                      <li key={item}>{NOT_COVERED_PT[item] ?? item}</li>
                    ))}
                  </ul>
                </section>
              </div>
            </div>
          )}
        </main>
      </div>
    </div>
  );
}
