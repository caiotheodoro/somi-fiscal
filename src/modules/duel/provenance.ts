import type { DuelExample, DuelReplay, DuelSide } from "@/lib/types";
import { parseCentavos, truthTaxBrl, type ArmKey } from "./duelMath";

/**
 * Tolerant readers for OPTIONAL evidence fields in the replay artifact.
 *
 * The shared `DuelReplay` type (src/lib/types.ts) only describes the base
 * schema. Curation, run-date, tolerance and prompt fields are added by the
 * exporter (scripts/export_static_data.py) and may change name between
 * artifact versions, so this module:
 *
 *   1. reads a short list of known aliases for the fields the panel gives a
 *      dedicated place to (tolerance, run date, finish reason, annotations);
 *   2. returns every remaining non-base key as an "extra field", which the
 *      panel renders verbatim under its artifact key. Nothing in the artifact
 *      is hidden because its name was not anticipated.
 *
 * Nothing here invents a value: an absent field reads as null / empty and the
 * panel says it is not in the artifact.
 */

export type Bag = Record<string, unknown>;

export const asBag = (v: unknown): Bag => (v !== null && typeof v === "object" && !Array.isArray(v) ? (v as Bag) : {});

const present = (v: unknown): boolean => v !== null && v !== undefined && v !== "";

export type Found = { field: string; value: unknown };

/** First present value among `keys`, searched in `bag` and then in the named nested objects. */
export function findField(bag: Bag, keys: readonly string[], nested: readonly string[] = []): Found | null {
  for (const k of keys) if (present(bag[k])) return { field: k, value: bag[k] };
  for (const n of nested) {
    const inner = asBag(bag[n]);
    for (const k of keys) if (present(inner[k])) return { field: `${n}.${k}`, value: inner[k] };
  }
  return null;
}

/* ------------------------------------------------------------------ */
/* Base schema keys (rendered by dedicated UI, never as "extra")        */
/* ------------------------------------------------------------------ */

export const REPLAY_BASE_KEYS: readonly string[] = [
  "schema_version",
  "model_id",
  "split",
  "seed",
  "prompt_variant",
  "limit_per_family",
  "status",
  "examples",
];

export const EXAMPLE_BASE_KEYS: readonly string[] = [
  "task_id",
  "family",
  "as_of",
  "transaction_value_brl",
  "facts",
  "prompt_pt",
  "ground_truth",
  "proof_dag",
  "closed_book",
  "oracle_statute",
];

export const SIDE_BASE_KEYS: readonly string[] = [
  "parsed_ok",
  "abstained",
  "predicted_tax_brl",
  "error_brl",
  "predicted_fields",
  "cited_rule_ids",
  "confidence",
  "raw_text",
  "prompt_sha256",
];

/**
 * Keys of `bag` that are neither base schema nor already shown elsewhere, in artifact order.
 * Only top-level names in `consumed` are skipped: a nested read such as
 * "scoring.accuracy_tolerance_brl" leaves the whole `scoring` object listed, so
 * its other members are not hidden.
 */
export function extraFields(bag: Bag, base: readonly string[], consumed: readonly string[] = []): Array<[string, unknown]> {
  const skip = new Set<string>([...base, ...consumed.filter((c) => !c.includes("."))]);
  return Object.entries(bag).filter(([k, v]) => !skip.has(k) && v !== undefined);
}

/* ------------------------------------------------------------------ */
/* Tolerance                                                           */
/* ------------------------------------------------------------------ */

const TOLERANCE_KEYS = ["accuracy_tolerance_brl", "exact_accuracy_tolerance_brl", "tolerance_brl"] as const;
const SCORING_NESTED = ["scoring", "metric", "metrics", "evaluation", "provenance"] as const;

export type Tolerance = {
  /** Tolerance in integer centavos (always > 0). */
  centavos: number;
  /** Artifact field the value was read from, e.g. "scoring.accuracy_tolerance_brl". */
  field: string;
};

/**
 * The scoring tolerance the artifact declares, if any. Never defaulted: with no
 * (or a malformed / non-positive) tolerance the panel shows the strict metric only.
 */
export function readTolerance(replay: DuelReplay): Tolerance | null {
  const found = findField(asBag(replay), TOLERANCE_KEYS, SCORING_NESTED);
  if (!found) return null;
  const raw = typeof found.value === "number" ? String(found.value) : found.value;
  const centavos = parseCentavos(raw);
  if (centavos === null || centavos <= 0) return null;
  return { centavos, field: found.field };
}

/* ------------------------------------------------------------------ */
/* Run dates, finish reason                                            */
/* ------------------------------------------------------------------ */

const RUN_DATE_KEYS = [
  "run_date",
  "run_date_utc",
  "run_window_utc",
  "run_started_at_utc",
  "run_started_at",
  "recorded_at_utc",
  "recorded_at",
  "created_at_utc",
  "created_at",
  "timestamp_utc",
  "timestamp",
] as const;
const RUN_NESTED = ["provenance", "run", "run_provenance"] as const;

const dateField = (bag: Bag, nested: readonly string[] = []): Found | null => {
  const f = findField(bag, RUN_DATE_KEYS, nested);
  return f && typeof f.value === "string" ? f : null;
};

/** Run date of the whole replay, exactly as the artifact states it. Only a string counts as a date. */
export function readReplayRunDate(replay: DuelReplay): Found | null {
  return dateField(asBag(replay), RUN_NESTED);
}

export type RunDateStatus = { status: string | null; note: string | null; field: string };

/** What the artifact says about run dates when it has none (e.g. `run_dates.status = "not_recorded_upstream"`). */
export function readRunDateStatus(source: unknown): RunDateStatus | null {
  const bag = asBag(source);
  const block = asBag(bag.run_dates);
  const status = typeof block.status === "string" ? block.status : null;
  const note = typeof block.note === "string" ? block.note : null;
  if (status !== null || note !== null) return { status, note, field: "run_dates" };
  if (typeof bag.run_date_status === "string") return { status: bag.run_date_status, note: null, field: "run_date_status" };
  return null;
}

/** Upstream contabench arm names for the two replayed arms. */
export const UPSTREAM_ARM: Record<ArmKey, string> = {
  closed_book: "arm0_parametric",
  oracle_statute: "arm1b_oracle_statute",
};

const PER_ARM_CONTAINERS = ["source_runs", "runs", "arms", "arm_runs", "run_provenance", "provenance"] as const;

/**
 * Replay-level record describing one arm's run (source files, hashes, commit bounds…), if the artifact has one.
 * Accepts a map keyed by arm or a list of records carrying an `arm` field.
 */
export function readArmRun(replay: DuelReplay, arm: ArmKey): { field: string; bag: Bag } | null {
  const top = asBag(replay);
  const names = [arm, UPSTREAM_ARM[arm]];
  for (const c of PER_ARM_CONTAINERS) {
    const raw = top[c];
    if (Array.isArray(raw)) {
      const i = raw.findIndex((r) => names.includes(String(asBag(r).arm)));
      if (i >= 0) return { field: `${c}[${i}]`, bag: asBag(raw[i]) };
      continue;
    }
    const container = asBag(raw);
    for (const key of names) {
      const inner = asBag(container[key]);
      if (Object.keys(inner).length > 0) return { field: `${c}.${key}`, bag: inner };
    }
  }
  return null;
}

/** Run date for one recorded answer: the side's own field, else the arm's run record, else the replay's. */
export function readSideRunDate(replay: DuelReplay, arm: ArmKey, side: DuelSide): Found | null {
  const own = dateField(asBag(side), RUN_NESTED);
  if (own) return own;
  const armRun = readArmRun(replay, arm);
  if (armRun) {
    const f = dateField(armRun.bag);
    if (f) return { field: `${armRun.field}.${f.field}`, value: f.value };
  }
  return readReplayRunDate(replay);
}

export type CommitBounds = { first: string | null; last: string | null; field: string };

/**
 * Git author dates of the commits that first added and last changed an arm's raw answer file.
 * They bound when the answers were collected; they are not run dates.
 */
export function readCommitBounds(armRun: { field: string; bag: Bag } | null): CommitBounds | null {
  if (!armRun) return null;
  const first = typeof armRun.bag.raw_git_first_commit_at === "string" ? armRun.bag.raw_git_first_commit_at : null;
  const last = typeof armRun.bag.raw_git_last_commit_at === "string" ? armRun.bag.raw_git_last_commit_at : null;
  return first || last ? { first, last, field: armRun.field } : null;
}

const FINISH_KEYS = ["finish_reason", "stop_reason", "finish_reasons"] as const;

export function readFinishReason(side: DuelSide): Found | null {
  return findField(asBag(side), FINISH_KEYS, ["usage", "provenance"]);
}

/* ------------------------------------------------------------------ */
/* Curation / contestability annotations                               */
/* ------------------------------------------------------------------ */

const ANNOTATION_KEYS = [
  "annotations",
  "annotation",
  "curation_note",
  "curation_notes",
  "legal_contestability",
  "contestability",
  "legal_notes",
  "legal_note",
  "caveats",
  "caveat",
  "limitations",
  "notes",
  "note",
  "warning",
  "warnings",
  "tags",
  "labels",
  "flags",
] as const;

const TEXT_KEYS = ["text_pt", "note_pt", "text", "note", "detail", "description", "message", "reason", "rationale", "pt"];
const KIND_KEYS = ["kind", "type", "code", "category", "id", "tag"];
const LABEL_KEYS = ["label_pt", "title_pt", "label", "title"];
const CITATION_KEYS = ["citation", "legal_basis", "basis", "source", "reference", "references", "url"];
const SEVERITY_KEYS = ["severity", "level", "weight"];

const LEGAL_RE = /legal|contest|jur[ií]d|premis|split|art(?:igo)?[._ ]?\d|lei\b/i;

export type Annotation = {
  /** Artifact path the annotation was read from, e.g. "annotations[0]" or "curation.legal_contestability". */
  field: string;
  /** Machine code as written in the artifact (kind / type / code / the object key), if any. */
  kind: string | null;
  label: string | null;
  /** Annotation text as written in the artifact. Empty for a bare flag. */
  text: string;
  citation: string | null;
  severity: string | null;
  /** True when the field name or kind marks it as a legal-contestability note. */
  legal: boolean;
};

const str = (v: unknown): string | null => {
  if (typeof v === "string") return v.trim() === "" ? null : v;
  if (typeof v === "number") return String(v);
  if (Array.isArray(v) && v.length > 0 && v.every((x) => typeof x === "string")) return v.join("; ");
  return null;
};

const firstStr = (bag: Bag, keys: readonly string[]): string | null => {
  for (const k of keys) {
    const s = str(bag[k]);
    if (s !== null) return s;
  }
  return null;
};

function collect(value: unknown, field: string, inheritedKind: string | null, out: Annotation[]): void {
  if (value === null || value === undefined || value === false || value === "") return;
  const mk = (a: Partial<Annotation> & { text: string }): Annotation => {
    const kind = a.kind ?? inheritedKind;
    return {
      field,
      kind,
      label: a.label ?? null,
      text: a.text,
      citation: a.citation ?? null,
      severity: a.severity ?? null,
      legal: LEGAL_RE.test(field) || (kind !== null && LEGAL_RE.test(kind)),
    };
  };
  if (typeof value === "string" || typeof value === "number") {
    out.push(mk({ text: String(value) }));
    return;
  }
  if (value === true) {
    out.push(mk({ text: "" }));
    return;
  }
  if (Array.isArray(value)) {
    value.forEach((v, i) => collect(v, `${field}[${i}]`, inheritedKind, out));
    return;
  }
  const bag = asBag(value);
  const text = firstStr(bag, TEXT_KEYS);
  const kind = firstStr(bag, KIND_KEYS);
  const label = firstStr(bag, LABEL_KEYS);
  if (text !== null || kind !== null || label !== null) {
    out.push(
      mk({
        text: text ?? "",
        kind,
        label,
        citation: firstStr(bag, CITATION_KEYS),
        severity: firstStr(bag, SEVERITY_KEYS),
      }),
    );
    return;
  }
  // A plain map such as { legal_contestability: "...", low_information: true }: one annotation per entry.
  for (const [k, v] of Object.entries(bag)) collect(v, `${field}.${k}`, k, out);
}

/** Curation and contestability notes carried by an artifact object (replay or example), verbatim. */
export function readAnnotations(source: unknown): { annotations: Annotation[]; consumed: string[] } {
  const bag = asBag(source);
  const annotations: Annotation[] = [];
  const consumed: string[] = [];
  for (const key of ANNOTATION_KEYS) {
    if (!(key in bag)) continue;
    consumed.push(key);
    collect(bag[key], key, null, annotations);
  }
  return { annotations, consumed };
}

/* ------------------------------------------------------------------ */
/* Observations derived from base fields (not artifact annotations)    */
/* ------------------------------------------------------------------ */

/** Engine rule whose output depends on a scenario premise rather than on a rule in operation. */
export const PREMISE_RULE_ID = "LC214_ART47_SPLIT_PAYMENT_CREDIT";

export type DerivedNote = "zero_truth" | "premise_rule";

/**
 * Structural observations computed from the base fields of an example. They are
 * shown apart from artifact annotations and labelled as derived; they are not
 * legal review.
 */
export function deriveNotes(example: DuelExample): DerivedNote[] {
  const notes: DerivedNote[] = [];
  if (parseCentavos(truthTaxBrl(example)) === 0) notes.push("zero_truth");
  if ((example.proof_dag ?? []).some((s) => s.rule_id === PREMISE_RULE_ID)) notes.push("premise_rule");
  return notes;
}

/* ------------------------------------------------------------------ */
/* Generic value shape helpers                                         */
/* ------------------------------------------------------------------ */

/** Text form of an artifact value for verbatim display; objects and arrays are pretty-printed JSON. */
export function fieldText(value: unknown): string {
  if (value === null || value === undefined) return "\u2014";
  if (typeof value === "string") return value;
  if (typeof value === "object") {
    try {
      return JSON.stringify(value, null, 2);
    } catch {
      return String(value);
    }
  }
  return String(value);
}

/** Long or multi-line values get their own scrollable block instead of a table cell. */
export function isLongText(value: unknown): boolean {
  const text = fieldText(value);
  return text.length > 140 || (typeof value === "string" && value.includes("\n"));
}

/**
 * Per-arm containers (e.g. `source_runs`) whose every member is shown inside an arm
 * card, so they need not be repeated among the replay's extra fields.
 */
export function fullyShownArmContainers(replay: DuelReplay): string[] {
  const top = asBag(replay);
  const armNames = new Set<string>([...Object.keys(UPSTREAM_ARM), ...Object.values(UPSTREAM_ARM)]);
  const out: string[] = [];
  for (const c of PER_ARM_CONTAINERS) {
    const raw = top[c];
    if (Array.isArray(raw)) {
      if (raw.length > 0 && raw.every((r) => armNames.has(String(asBag(r).arm)))) out.push(c);
      continue;
    }
    const keys = Object.keys(asBag(raw));
    if (keys.length > 0 && keys.every((k) => armNames.has(k))) out.push(c);
  }
  return out;
}

/* ------------------------------------------------------------------ */
/* Curation block (artifact schema 1.1.0)                              */
/* ------------------------------------------------------------------ */

const strings = (v: unknown): string[] =>
  Array.isArray(v) ? v.filter((x): x is string => typeof x === "string" && x !== "") : typeof v === "string" && v ? [v] : [];

/** Tier the artifact uses for an engine value that rests on a contestable premise. */
export const CONTESTABLE_TIER = "contestable_premise";

export type ExampleCuration = {
  tier: string | null;
  /** Machine flag codes, as written. */
  flags: string[];
  /** Curation notes, verbatim (pt-BR in the current artifact). */
  notes: string[];
  /** `reviewed_by_tax_professional`, when the artifact states it. */
  reviewed: boolean | null;
  /** Remaining members of the curation object, shown verbatim. */
  rest: Array<[string, unknown]>;
  /** True when the tier or a flag marks a contestable legal premise. */
  contestable: boolean;
};

/** Per-example `curation` object: tier, flags, notes. Null when the example has none. */
export function readExampleCuration(example: unknown): ExampleCuration | null {
  const raw = asBag(example).curation;
  if (raw === null || raw === undefined) return null;
  if (typeof raw === "string") {
    return { tier: null, flags: [], notes: strings(raw), reviewed: null, rest: [], contestable: false };
  }
  const c = asBag(raw);
  const tier = typeof c.tier === "string" ? c.tier : null;
  const flags = strings(c.flags);
  const noteKey = "notes_pt" in c ? "notes_pt" : "notes";
  const reviewed = typeof c.reviewed_by_tax_professional === "boolean" ? c.reviewed_by_tax_professional : null;
  return {
    tier,
    flags,
    notes: strings(c[noteKey]),
    reviewed,
    rest: extraFields(c, ["tier", "flags", noteKey, "reviewed_by_tax_professional"]),
    contestable: tier === CONTESTABLE_TIER || (tier !== null && /contest/i.test(tier)),
  };
}

export const TALLY_KEYS = ["centavo_exact", "within_tolerance_not_exact", "wrong", "unparseable", "abstained"] as const;
export type RecordedArmTally = Record<(typeof TALLY_KEYS)[number], number>;
export type RecordedTally = { field: string; n: number } & Record<ArmKey, RecordedArmTally>;

function readTally(value: unknown, field: string): RecordedTally | null {
  const t = asBag(value);
  if (typeof t.n !== "number") return null;
  const arm = (k: ArmKey): RecordedArmTally | null => {
    const a = asBag(t[k]);
    const out = {} as RecordedArmTally;
    for (const key of TALLY_KEYS) {
      if (typeof a[key] !== "number") return null;
      out[key] = a[key] as number;
    }
    return out;
  };
  const closed = arm("closed_book");
  const statute = arm("oracle_statute");
  return closed && statute ? { field, n: t.n, closed_book: closed, oracle_statute: statute } : null;
}

export type ReplayCuration = {
  selectionRule: string | null;
  disclaimer: string | null;
  reviewed: boolean | null;
  tierDefinitions: Record<string, string>;
  flagDefinitions: Record<string, string>;
  /** Tally the exporter recorded over the displayed examples (cross-checked against the rows). */
  displayed: RecordedTally | null;
  byTier: Array<{ tier: string; tally: RecordedTally }>;
  /** Tally over the full pool the displayed examples were drawn from. */
  pool: RecordedTally | null;
  poolDescription: string | null;
  rest: Array<[string, unknown]>;
};

const stringMap = (v: unknown): Record<string, string> =>
  Object.fromEntries(Object.entries(asBag(v)).filter((e): e is [string, string] => typeof e[1] === "string"));

/** Replay-level `curation` object: selection rule, definitions and recorded tallies. */
export function readReplayCuration(replay: unknown): ReplayCuration | null {
  const raw = asBag(replay).curation;
  if (raw === null || raw === undefined) return null;
  const c = asBag(raw);
  const displayed = asBag(c.displayed);
  const pool = asBag(c.pool);
  const s = (v: unknown) => (typeof v === "string" && v !== "" ? v : null);
  return {
    selectionRule: typeof raw === "string" ? raw : s(c.selection_rule),
    disclaimer: s(c.disclaimer),
    reviewed: typeof c.reviewed_by_tax_professional === "boolean" ? c.reviewed_by_tax_professional : null,
    tierDefinitions: stringMap(c.tier_definitions),
    flagDefinitions: stringMap(c.flag_definitions),
    displayed: readTally(displayed.tally, "curation.displayed.tally"),
    byTier: Object.entries(asBag(displayed.tally_by_tier)).flatMap(([tier, v]) => {
      const tally = readTally(v, `curation.displayed.tally_by_tier.${tier}`);
      return tally ? [{ tier, tally }] : [];
    }),
    pool: readTally(pool.tally, "curation.pool.tally"),
    poolDescription: s(pool.description),
    rest: [
      ...extraFields(c, [
        "selection_rule",
        "disclaimer",
        "reviewed_by_tax_professional",
        "tier_definitions",
        "flag_definitions",
        "displayed",
        "pool",
      ]),
      ...extraFields(pool, ["tally", "description"]).map(([k, v]): [string, unknown] => [`pool.${k}`, v]),
      ...extraFields(displayed, ["tally", "tally_by_tier"]).map(([k, v]): [string, unknown] => [`displayed.${k}`, v]),
    ],
  };
}

/* ------------------------------------------------------------------ */
/* Prompt reproduction                                                 */
/* ------------------------------------------------------------------ */

export type PromptReproduction = {
  /** File name of the published prompt materials, if stated. */
  materials: string | null;
  verifiedAtExport: boolean | null;
  nHashesVerified: number | null;
  note: string | null;
};

export function readPromptReproduction(replay: unknown): PromptReproduction | null {
  const raw = asBag(replay).prompt_reproduction;
  if (raw === null || raw === undefined) return null;
  const p = asBag(raw);
  return {
    materials: typeof p.materials === "string" && /^[\w.-]+\.json$/.test(p.materials) ? p.materials : null,
    verifiedAtExport: typeof p.verified_at_export === "boolean" ? p.verified_at_export : null,
    nHashesVerified: typeof p.n_hashes_verified === "number" ? p.n_hashes_verified : null,
    note: typeof p.note === "string" ? p.note : null,
  };
}

/** Side fields of schema 1.1.0 that the arm card shows in a dedicated place. */
export const SIDE_SHOWN_KEYS: readonly string[] = [
  "arm",
  "centavo_exact",
  "within_tolerance",
  "finish_reason",
  "raw_text_truncated_for_display",
];

/**
 * Whether the recorded per-side booleans agree with the verdict recomputed from
 * prediction, engine value and tolerance. Null when the side carries neither.
 */
export function recordedFlagsAgree(side: DuelSide, verdict: string, hasTolerance: boolean): boolean | null {
  const b = asBag(side);
  const checks: boolean[] = [];
  if (typeof b.centavo_exact === "boolean") checks.push(b.centavo_exact === (verdict === "exact"));
  if (typeof b.within_tolerance === "boolean" && hasTolerance) {
    checks.push(b.within_tolerance === (verdict === "exact" || verdict === "within_tolerance"));
  }
  return checks.length === 0 ? null : checks.every(Boolean);
}
