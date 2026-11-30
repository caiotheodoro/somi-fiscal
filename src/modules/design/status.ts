/**
 * Maps the status strings that appear in public/data/*.json to a badge tone
 * and a pt-BR label, so every module shows the same claim the same way.
 *
 * Anything this file does not recognise falls back to the neutral tone and is
 * shown verbatim. It never falls back to "positive": a label the design
 * system has not seen must not look verified.
 */

export type Tone =
  | "positive"
  | "caution"
  | "info"
  | "speculative"
  | "critical"
  | "neutral";

export type StatusDisplay = {
  tone: Tone;
  /** Short pt-BR text for the badge. */
  label: string;
  /** One-character non-colour cue, rendered aria-hidden next to the label. */
  glyph: string;
};

export const TONE_GLYPH: Record<Tone, string> = {
  positive: "✓",
  caution: "≈",
  info: "§",
  speculative: "?",
  critical: "!",
  neutral: "·",
};

function display(tone: Tone, label: string): StatusDisplay {
  return { tone, label, glyph: TONE_GLYPH[tone] };
}

/**
 * Keys are the exact strings found in the generated artifacts: the three
 * coverage labels in presets.json rows, rate_schedule.label in presets.json,
 * rfb_receipt.mode in evidence.json, and the top-level status of
 * duel-replay.json and eval-scorecard.json.
 */
export const KNOWN_STATUS: Record<string, StatusDisplay> = {
  "Método comparado com Receita": display("positive", "Método comparado com Receita"),
  "Fora da conferência RFB": display("neutral", "Fora da conferência RFB"),
  "Alíquota estatutária": display("info", "Alíquota estatutária"),
  "Alíquota estimada": display("caution", "Alíquota estimada"),
  "Modelo próprio": display("neutral", "Modelo próprio"),
  official_baseline_est: display("caution", "Estimativa de referência do motor"),
  live_rfb: display("positive", "Comparado com a calculadora da Receita"),
  real_recorded_replay_runs_not_live: display("info", "Replay gravado, não ao vivo"),
  pilot_dev_val_only_not_test_frozen: display("caution", "Piloto, não confirmatório"),
};

/** Statuses the UI produces itself rather than reading from an artifact. */
export const UI_STATUS = {
  hypothetical: display("speculative", "Cenário hipotético"),
  humanSignoff: display("caution", "Requer revisão humana"),
  notCovered: display("neutral", "Fora da conferência"),
  mismatch: display("critical", "Divergência"),
} as const;

export function statusDisplay(raw: string): StatusDisplay {
  if (Object.prototype.hasOwnProperty.call(KNOWN_STATUS, raw)) {
    return KNOWN_STATUS[raw];
  }
  return display("neutral", raw);
}

/** Chart series names, matching the --sf-viz-* tokens and data-series values. */
export type VizSeries = "legacy" | "cbs" | "ibs" | "is" | "credit";

export const VIZ_SERIES: Record<VizSeries, { label: string; cssVar: string }> = {
  legacy: { label: "Tributos atuais", cssVar: "var(--sf-viz-legacy)" },
  cbs: { label: "CBS", cssVar: "var(--sf-viz-cbs)" },
  ibs: { label: "IBS", cssVar: "var(--sf-viz-ibs)" },
  is: { label: "Imposto Seletivo", cssVar: "var(--sf-viz-is)" },
  credit: { label: "Crédito", cssVar: "var(--sf-viz-credit)" },
};
