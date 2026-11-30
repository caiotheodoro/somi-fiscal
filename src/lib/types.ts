export type Coverage = {
  cbs_ibs_is_arithmetic: string;
  legacy_tax_arithmetic: string;
  post_2026_reference_rates: string;
  scope_note: string;
};

export type ProofStep = {
  rule_id: string;
  citation: string;
  formula: string;
  inputs: Record<string, unknown>;
  output: unknown;
};

export type TransitionAnswer = {
  regime_era: string;
  legacy_tax_brl: string;
  cbs_highlighted_brl: string;
  ibs_highlighted_brl: string;
  is_highlighted_brl: string;
  highlighted_tax_brl: string;
  net_cash_payable_brl: string;
  recoverable_credit_brl: string;
  pis_cofins_compensation_2026_brl: string;
  total_invoice_brl: string;
};

export type PresetRow = {
  year: number;
  as_of: string;
  answer: TransitionAnswer;
  proof_dag: ProofStep[];
  coverage: Coverage;
};

export type Preset = {
  id: string;
  label: string;
  operation: string;
  facts: Record<string, unknown>;
  rows: PresetRow[];
};

export type PresetsData = {
  schema_version: string;
  generated_by: string;
  engine: { repo: string; commit: string; source_path: string; note: string };
  rate_schedule: Record<string, unknown>;
  years: number[];
  presets: Preset[];
};

export type EvidenceData = {
  rfb_receipt: {
    mode: string;
    rfb_repo: string;
    rfb_commit_sha: string;
    rfb_db_version: { version: string; date: string };
    n_vectors: number;
    n_compared: number;
    compared_by_stratum: Record<string, number>;
    fields_compared: string[];
    tolerance_brl: string;
    n_discrepancies: number;
    negative_control?: Record<string, unknown>;
    rfb_rejected?: Record<string, number>;
    n_rfb_rejected?: number;
    excluded_not_implemented_by_rfb?: string[];
    not_covered: string[];
    sha256: string;
  };
  baseline_measurement_card: {
    split: string;
    seed: number;
    n_items: number;
    n_trajectories: number;
    arms: Record<string, Record<string, number>>;
    sha256: string;
  };
};

export type EvalRow = {
  artifact: string;
  sha256: string;
  model_id: string;
  arm: string;
  split: string;
  seed: number;
  prompt_variant: number;
  n_items: number;
  n_unparseable: number;
  n_truncated_by_token_budget: number;
  list_cost_usd: number;
  exact_accuracy: number;
  centavo_accuracy: number;
  fields_accuracy: number | null;
  citation_dag_f1: number | null;
  efl_bps_mean: number | null;
  efl_bps_ci_low: number | null;
  efl_bps_ci_high: number | null;
  abstain_rate: number;
  adaptive_ece_15: number | null;
};

export type EvalScorecard = {
  status: string;
  warning: string;
  rows: EvalRow[];
};

export type DuelSide = {
  parsed_ok: boolean;
  abstained: boolean;
  predicted_tax_brl: string | null;
  error_brl: string | null;
  predicted_fields: Record<string, unknown>;
  cited_rule_ids: string[];
  confidence: number | null;
  raw_text: string;
  prompt_sha256: string;
};

export type DuelExample = {
  task_id: string;
  family: string;
  as_of: string;
  transaction_value_brl: string;
  facts: Record<string, unknown>;
  prompt_pt: string;
  ground_truth: Record<string, unknown>;
  proof_dag: ProofStep[];
  closed_book: DuelSide;
  oracle_statute: DuelSide;
};

export type DuelReplay = {
  model_id: string;
  split: string;
  seed: number;
  prompt_variant: number;
  status: string;
  examples: DuelExample[];
};

export type ScenarioInput = {
  taxDueBrl: number;
  withholdingPct: number;
  settlementLagDays: number;
  creditRecoveryLagDays: number;
  dailyCarryingCostRate?: number;
};

export type ScenarioResult = {
  withheldBrl: number;
  settlementFloatCostBrl: number;
  creditRecoveryCostBrl: number;
  totalTimingCostBrl: number;
};
