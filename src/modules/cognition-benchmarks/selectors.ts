import {
  duelReplay,
  evalScorecard,
  evidenceData,
  presetsData,
  rateSensitivityData,
} from "@/lib/data";
import type { EvalRow, Preset, PresetsData } from "@/lib/types";
import {
  evaluateSide,
  formatBrl as formatDuelBrl,
  formatCentavos as formatDuelCentavos,
  truthTaxBrl,
  type Verdict,
} from "@/modules/duel/duelMath";
import { formatCentavos, formatRelativeChange, toCentavos } from "@/modules/time-machine/money";
import { amountDelta, findPreset, findRow } from "@/modules/time-machine/selectors";

/**
 * Pure display-only data selectors for `src/modules/cognition-benchmarks/`.
 *
 * Nothing here computes statutory values or embeds rate constants. Every figure
 * is read directly from the build-time static JSON imports in `@/lib/data` and
 * shaped into neutral plotting structures (`pctVal`, `amountBrl`, `score`).
 */

export type TransitionPoint = {
  year: number;
  pctVal: number;
  amountBrl: string;
  amountCents: number;
  lowPct: number;
  highPct: number;
  lowBrl: string;
  highBrl: string;
};

export type TransitionBand2033 = {
  lowPct: number;
  basePct: number;
  highPct: number;
  lowBrl: string;
  baseBrl: string;
  highBrl: string;
};

export type TransitionSeries = {
  id: string;
  title: string;
  shortTitle: string;
  netBaseBrl: string;
  points: TransitionPoint[];
  deltaRel: string;
  band2033: TransitionBand2033;
};

export type ScorecardSplit = "val_cal" | "dev";

export type ModelScoreEntry = {
  modelId: string;
  shortName: string;
  isDeterministic: boolean;
  closedCentavo: number | null;
  statuteCentavo: number | null;
  closedTol: number | null;
  statuteTol: number | null;
  nItems: number;
  nUnparseableClosed: number;
  nUnparseableStatute: number;
  nTruncatedClosed: number;
  nTruncatedStatute: number;
  citationF1Statute: number | null;
};

export type ModelScorecardSeries = {
  split: ScorecardSplit;
  deterministic: ModelScoreEntry;
  models: ModelScoreEntry[];
  staleLawScore: number;
  rfbCompared: number;
  rfbVectors: number;
  rfbDiscrepancies: number;
  rfbToleranceBrl: string;
  rfbDbVersion: string;
  negDiscrepancies: number;
  negCompared: number;
  status: string;
  warning: string;
};

export type ReplayHighlightSide = {
  verdict: Verdict;
  predictedBrl: string;
  errorBrl: string;
  errorCentavos: number | null;
  confidence: number | null;
  parsedOk: boolean;
};

export type ReplayHighlight = {
  taskId: string;
  family: string;
  asOf: string;
  year: number;
  operationValueBrl: string;
  truthBrl: string;
  closedBook: ReplayHighlightSide;
  oracleStatute: ReplayHighlightSide;
};

function sharePercent(partCents: number, baseCents: number): number {
  if (baseCents <= 0) return 0;
  return (partCents / baseCents) * 100;
}

function shortPresetTitle(label: string): string {
  return label.split(/\s+[—–]\s+/)[0]?.trim() || label;
}

function cleanModelShortName(modelId: string): string {
  return modelId.replace(/^opencode-go\//, "");
}

function lookupSchedulePreset(scheduleKey: string, presetId: string): Preset | undefined {
  const schedule: PresetsData | undefined = rateSensitivityData.schedules[scheduleKey];
  if (!schedule) return undefined;
  return schedule.presets.find((item) => item.id === presetId);
}

function payableCentsOf(preset: Preset | undefined, year: number): number {
  const row = findRow(preset, year);
  return toCentavos(row?.answer.net_cash_payable_brl) ?? 0;
}

/**
 * Returns all 5 presets across 2025..2033 with neutral plotting fields and
 * Senate counterfactual sensitivity bands (`cf_senate_24_5` .. `cf_senate_28_0`).
 */
export function getTransitionSeries(): TransitionSeries[] {
  const years = [...presetsData.years].sort((a, b) => a - b);
  const firstYear = years[0] ?? 2025;
  const lastYear = years[years.length - 1] ?? 2033;

  return presetsData.presets.map((preset) => {
    const rawNet =
      typeof preset.facts.net_price_ex_tax_brl === "string"
        ? preset.facts.net_price_ex_tax_brl
        : null;
    const netBaseCents = toCentavos(rawNet) ?? 0;
    const lowPreset = lookupSchedulePreset("cf_senate_24_5", preset.id);
    const highPreset = lookupSchedulePreset("cf_senate_28_0", preset.id);

    const points: TransitionPoint[] = years.map((year) => {
      const baseCents = payableCentsOf(preset, year);
      const lowCents = lowPreset ? payableCentsOf(lowPreset, year) : baseCents;
      const highCents = highPreset ? payableCentsOf(highPreset, year) : baseCents;
      return {
        year,
        pctVal: sharePercent(baseCents, netBaseCents),
        amountBrl: formatCentavos(baseCents),
        amountCents: baseCents,
        lowPct: sharePercent(lowCents, netBaseCents),
        highPct: sharePercent(highCents, netBaseCents),
        lowBrl: formatCentavos(lowCents),
        highBrl: formatCentavos(highCents),
      };
    });

    const startRow = findRow(preset, firstYear);
    const endRow = findRow(preset, lastYear);
    const delta = startRow && endRow ? amountDelta(endRow, startRow, "net_cash_payable_brl") : null;
    const deltaRel =
      (delta ? formatRelativeChange(delta.deltaCents, delta.baselineCents) : null) ?? "0,0%";

    const endPoint = points[points.length - 1];
    const band2033: TransitionBand2033 = endPoint
      ? {
          lowPct: endPoint.lowPct,
          basePct: endPoint.pctVal,
          highPct: endPoint.highPct,
          lowBrl: endPoint.lowBrl,
          baseBrl: endPoint.amountBrl,
          highBrl: endPoint.highBrl,
        }
      : {
          lowPct: 0,
          basePct: 0,
          highPct: 0,
          lowBrl: formatCentavos(0),
          baseBrl: formatCentavos(0),
          highBrl: formatCentavos(0),
        };

    return {
      id: preset.id,
      title: preset.label,
      shortTitle: shortPresetTitle(preset.label),
      netBaseBrl: formatCentavos(netBaseCents),
      points,
      deltaRel,
      band2033,
    };
  });
}

/**
 * Returns the deterministic engine reference plus recorded LLM pilot rows
 * (`seed === 0 && prompt_variant === 0`) for the requested split, alongside
 * RFB differential parity and negative-control counts from `evidence.json`.
 */
export function getModelScorecardSeries(split: ScorecardSplit): ModelScorecardSeries {
  const receipt = evidenceData.rfb_receipt;
  const control = (receipt.negative_control ?? {}) as {
    discrepancies?: number;
    n_compared?: number;
  };
  const card = evidenceData.baseline_measurement_card;
  const oracleArm = card.arms.oracle_engine ?? {};
  const staleArm = card.arms.stale_law ?? {};
  const oracleScore = oracleArm.exact_accuracy ?? 1;

  const deterministic: ModelScoreEntry = {
    modelId: "contabench",
    shortName: "contabench (motor)",
    isDeterministic: true,
    closedCentavo: oracleScore,
    statuteCentavo: oracleScore,
    closedTol: oracleScore,
    statuteTol: oracleScore,
    nItems: card.n_items,
    nUnparseableClosed: 0,
    nUnparseableStatute: 0,
    nTruncatedClosed: 0,
    nTruncatedStatute: 0,
    citationF1Statute: oracleArm.citation_dag_f1 ?? 1,
  };

  const canonicalRows = evalScorecard.rows.filter(
    (row) => row.split === split && row.seed === 0 && row.prompt_variant === 0,
  );

  const grouped = new Map<string, { closed?: EvalRow; statute?: EvalRow }>();
  for (const row of canonicalRows) {
    const slot = grouped.get(row.model_id) ?? {};
    if (row.arm === "arm0_parametric") slot.closed = row;
    else if (row.arm === "arm1b_oracle_statute") slot.statute = row;
    grouped.set(row.model_id, slot);
  }

  const models: ModelScoreEntry[] = Array.from(grouped.entries()).map(([modelId, pair]) => {
    const closed = pair.closed;
    const statute = pair.statute;
    return {
      modelId,
      shortName: cleanModelShortName(modelId),
      isDeterministic: false,
      closedCentavo: closed?.centavo_accuracy ?? null,
      statuteCentavo: statute?.centavo_accuracy ?? null,
      closedTol: closed?.exact_accuracy ?? null,
      statuteTol: statute?.exact_accuracy ?? null,
      nItems: statute?.n_items ?? closed?.n_items ?? 0,
      nUnparseableClosed: closed?.n_unparseable ?? 0,
      nUnparseableStatute: statute?.n_unparseable ?? 0,
      nTruncatedClosed: closed?.n_truncated_by_token_budget ?? 0,
      nTruncatedStatute: statute?.n_truncated_by_token_budget ?? 0,
      citationF1Statute: statute?.citation_dag_f1 ?? null,
    };
  });

  return {
    split,
    deterministic,
    models,
    staleLawScore: staleArm.exact_accuracy ?? 0,
    rfbCompared: receipt.n_compared,
    rfbVectors: receipt.n_vectors,
    rfbDiscrepancies: receipt.n_discrepancies,
    rfbToleranceBrl: receipt.tolerance_brl,
    rfbDbVersion: receipt.rfb_db_version.version,
    negDiscrepancies: control.discrepancies ?? 0,
    negCompared: control.n_compared ?? 0,
    status: evalScorecard.status,
    warning: evalScorecard.warning,
  };
}

const HIGHLIGHT_TASK_IDS = ["dev_T6_0007", "dev_T6_0000"] as const;

/**
 * Extracts exact engine truth vs recorded closed-book and statute-in-prompt
 * predictions and signed BRL errors for the two canonical duel highlights
 * (`dev_T6_0007` and `dev_T6_0000`) via `evaluateSide` and `truthTaxBrl`.
 */
export function getReplayHighlights(): ReplayHighlight[] {
  const out: ReplayHighlight[] = [];

  for (const taskId of HIGHLIGHT_TASK_IDS) {
    const example = duelReplay.examples.find((item) => item.task_id === taskId);
    if (!example) continue;

    const truthRaw = truthTaxBrl(example);
    const closedEval = evaluateSide(example.closed_book, truthRaw);
    const statuteEval = evaluateSide(example.oracle_statute, truthRaw);
    const yearMatch = /^(\d{4})/.exec(example.as_of);

    out.push({
      taskId: example.task_id,
      family: example.family,
      asOf: example.as_of,
      year: yearMatch ? Number(yearMatch[1]) : 0,
      operationValueBrl: formatDuelBrl(example.transaction_value_brl),
      truthBrl: formatDuelBrl(truthRaw),
      closedBook: {
        verdict: closedEval.verdict,
        predictedBrl: formatDuelBrl(example.closed_book.predicted_tax_brl),
        errorBrl:
          closedEval.errorCentavos === null
            ? formatDuelBrl(example.closed_book.error_brl, { signed: true })
            : formatDuelCentavos(closedEval.errorCentavos, { signed: true }),
        errorCentavos: closedEval.errorCentavos,
        confidence: example.closed_book.confidence,
        parsedOk: example.closed_book.parsed_ok,
      },
      oracleStatute: {
        verdict: statuteEval.verdict,
        predictedBrl: formatDuelBrl(example.oracle_statute.predicted_tax_brl),
        errorBrl:
          statuteEval.errorCentavos === null
            ? formatDuelBrl(example.oracle_statute.error_brl, { signed: true })
            : formatDuelCentavos(statuteEval.errorCentavos, { signed: true }),
        errorCentavos: statuteEval.errorCentavos,
        confidence: example.oracle_statute.confidence,
        parsedOk: example.oracle_statute.parsed_ok,
      },
    });
  }

  return out;
}

/**
 * Convenience lookup used by editorial hero strips when highlighting the two
 * mirror-image flagship sectors (`industria-moveis` and `servico-tecnologia`).
 */
export function getFlagshipDeltaPair(): {
  industryRel: string;
  techRel: string;
} {
  const ind = findPreset(presetsData, "industria-moveis");
  const ind25 = findRow(ind, 2025);
  const ind33 = findRow(ind, 2033);
  const indDelta = ind25 && ind33 ? amountDelta(ind33, ind25, "net_cash_payable_brl") : null;

  const tech = findPreset(presetsData, "servico-tecnologia");
  const tech25 = findRow(tech, 2025);
  const tech33 = findRow(tech, 2033);
  const techDelta = tech25 && tech33 ? amountDelta(tech33, tech25, "net_cash_payable_brl") : null;

  return {
    industryRel:
      (indDelta ? formatRelativeChange(indDelta.deltaCents, indDelta.baselineCents) : null) ??
      "0,0%",
    techRel:
      (techDelta ? formatRelativeChange(techDelta.deltaCents, techDelta.baselineCents) : null) ??
      "0,0%",
  };
}
