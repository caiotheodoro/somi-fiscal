import presetsJson from "../../public/data/presets.json";
import evidenceJson from "../../public/data/evidence.json";
import evalScorecardJson from "../../public/data/eval-scorecard.json";
import duelReplayJson from "../../public/data/duel-replay.json";
import scenarioVectorsJson from "../../public/data/scenario-vectors.json";
import rateSensitivityJson from "../../public/data/rate-sensitivity.json";
import artifactManifestJson from "../../public/data/artifact-manifest.json";
import type { DuelReplay, EvalScorecard, EvidenceData, PresetsData } from "./types";

export const presetsData = presetsJson as unknown as PresetsData;
export const evidenceData = evidenceJson as unknown as EvidenceData;
export const evalScorecard = evalScorecardJson as unknown as EvalScorecard;
export const duelReplay = duelReplayJson as unknown as DuelReplay;
export const scenarioVectors = scenarioVectorsJson;
export const rateSensitivityData = rateSensitivityJson as unknown as {
  note: string;
  total_reference_rates: Record<string, string>;
  schedules: Record<string, PresetsData>;
};
export const artifactManifest = artifactManifestJson as {
  artifacts: Record<string, { sha256: string }>;
  supplementary_artifacts?: Record<string, { sha256: string }>;
  generated_at_utc: string;
};

export function brl(value: string | number | null | undefined): string {
  const n = typeof value === "string" ? Number(value) : value ?? 0;
  return new Intl.NumberFormat("pt-BR", { style: "currency", currency: "BRL" }).format(n);
}

export function pct(value: number | null | undefined, digits = 1): string {
  if (value === null || value === undefined || Number.isNaN(value)) return "n/a";
  return `${(value * 100).toFixed(digits).replace(".", ",")}%`;
}

export function decimalString(n: number): string {
  return n.toFixed(2);
}
