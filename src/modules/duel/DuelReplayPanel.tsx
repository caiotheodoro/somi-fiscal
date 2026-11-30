"use client";

// The default React import keeps the classic JSX transform working under vitest (no project vitest config).
import React, { useId, useMemo, useState } from "react";
import type { DuelExample, DuelReplay, DuelSide, ProofStep } from "@/lib/types";
import * as C from "./copy";
import { ARM_LABEL, ARM_SHORT, ARM_SUB, DERIVED_NOTE, L, PICK_MARK, VERDICT_LABEL } from "./copy";
import {
  ARM_KEYS,
  RECORDED_REPLAY_STATUS,
  displayValue,
  evaluateSide,
  formatBrl,
  formatCentavos,
  prettyRaw,
  shortHash,
  strictCount,
  tallyReplay,
  toleranceCount,
  truthTaxBrl,
  type ArmKey,
  type SideResult,
  type Verdict,
} from "./duelMath";
import {
  EXAMPLE_BASE_KEYS,
  PREMISE_RULE_ID,
  REPLAY_BASE_KEYS,
  SIDE_BASE_KEYS,
  SIDE_SHOWN_KEYS,
  asBag,
  deriveNotes,
  extraFields,
  fieldText,
  fullyShownArmContainers,
  isLongText,
  readAnnotations,
  readArmRun,
  readCommitBounds,
  readExampleCuration,
  readFinishReason,
  readPromptReproduction,
  readReplayCuration,
  readReplayRunDate,
  readRunDateStatus,
  readSideRunDate,
  readTolerance,
  recordedFlagsAgree,
  type Annotation,
  type ExampleCuration,
  type Found,
  type PromptReproduction,
  type RecordedTally,
  type ReplayCuration,
  type RunDateStatus,
  type Tolerance,
} from "./provenance";
import styles from "./duel.module.css";

export type DuelReplayPanelProps = {
  /** Recorded replay artifact (public/data/duel-replay.json). */
  replay: DuelReplay;
  /** sha256 of the replay artifact, if the caller has it (artifact-manifest.json). */
  artifactSha256?: string;
  /** Task to show first; defaults to the first example. */
  initialTaskId?: string;
  className?: string;
};

const VERDICT_CLASS: Record<Verdict, string> = {
  exact: styles.good,
  within_tolerance: styles.near,
  off: styles.bad,
  abstained: styles.neutral,
  unparseable: styles.bad,
  no_prediction: styles.neutral,
};

const VERDICT_MARK: Record<Verdict, string> = {
  exact: "\u2713",
  within_tolerance: "\u2248",
  off: "\u2717",
  abstained: "\u2013",
  unparseable: "?",
  no_prediction: "\u2013",
};

function cx(...parts: Array<string | false | null | undefined>): string {
  return parts.filter(Boolean).join(" ");
}

function VerdictBadge({ verdict }: { verdict: Verdict }) {
  return (
    <span className={cx(styles.badge, VERDICT_CLASS[verdict])}>
      <span aria-hidden="true">{VERDICT_MARK[verdict]}</span> {VERDICT_LABEL[verdict]}
    </span>
  );
}

function KeyValueTable({ entries, money }: { entries: Array<[string, unknown]>; money?: boolean }) {
  return (
    <table className={styles.kv}>
      <tbody>
        {entries.map(([k, v]) => (
          <tr key={k}>
            <th scope="row">{k}</th>
            <td>{money && k.endsWith("_brl") ? formatBrl(v) : displayValue(v)}</td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}

/**
 * Verbatim rendering of artifact fields the panel has no dedicated place for.
 * Short values go in a table under their artifact key; long or multi-line text
 * (a full prompt, a statute excerpt) gets its own scrollable block.
 */
function ArtifactFields({ entries }: { entries: Array<[string, unknown]> }) {
  const short = entries.filter(([, v]) => !isLongText(v));
  const long = entries.filter(([, v]) => isLongText(v));
  return (
    <>
      {short.length > 0 && <KeyValueTable entries={short} money />}
      {long.map(([k, v]) => {
        const text = fieldText(v);
        return (
          <div key={k} className={styles.longField}>
            <p className={styles.longFieldHead}>
              <code>{k}</code>
              {typeof v === "string" && (
                <span className={styles.dim}>
                  {" "}
                  ({v.length} {L.characters})
                </span>
              )}
            </p>
            <pre className={styles.raw} tabIndex={0}>
              {text}
            </pre>
          </div>
        );
      })}
    </>
  );
}

function FoundValue({ found }: { found: Found | null }) {
  if (!found) return <span className={styles.absent}>{C.NOT_IN_ARTIFACT}</span>;
  return (
    <>
      <span className={styles.mono}>{displayValue(found.value)}</span>{" "}
      <span className={styles.dim}>
        ({L.field} <code>{found.field}</code>)
      </span>
    </>
  );
}

function AnnotationList({ items }: { items: Annotation[] }) {
  return (
    <ul className={styles.annList}>
      {items.map((a, i) => (
        <li key={`${a.field}-${i}`} data-annotation-field={a.field}>
          {a.label && <strong>{a.label}. </strong>}
          {a.text ? <span>{a.text}</span> : <span className={styles.dim}>{C.FLAG_ONLY_NOTE}</span>}
          <span className={styles.annMeta}>
            {a.kind && <code>{a.kind}</code>}
            {a.severity && <span>{a.severity}</span>}
            {a.citation && <span>{a.citation}</span>}
            <span>
              {L.field} <code>{a.field}</code>
            </span>
          </span>
        </li>
      ))}
    </ul>
  );
}

function Annotations({ items, testId }: { items: Annotation[]; testId: string }) {
  const legal = items.filter((a) => a.legal);
  const other = items.filter((a) => !a.legal);
  if (items.length === 0) return null;
  return (
    <div className={styles.annotations} data-testid={testId}>
      {legal.length > 0 && (
        <section className={cx(styles.ann, styles.annLegal)} role="note" data-testid={`${testId}-legal`}>
          <h5>{C.LEGAL_HEADING}</h5>
          <p className={styles.dim}>{C.LEGAL_SOURCE_NOTE}</p>
          <AnnotationList items={legal} />
        </section>
      )}
      {other.length > 0 && (
        <section className={styles.ann} role="note">
          <h5>{C.ANNOTATIONS_HEADING}</h5>
          <p className={styles.dim}>{C.ANNOTATIONS_SOURCE_NOTE}</p>
          <AnnotationList items={other} />
        </section>
      )}
    </div>
  );
}

function proofTitle(step: ProofStep): string {
  if (step.rule_id === PREMISE_RULE_ID) {
    return C.PREMISE_PROOF_TITLE;
  }
  return step.citation;
}

function ProofSteps({ steps }: { steps: ProofStep[] }) {
  return (
    <ol className={styles.proof}>
      {steps.map((step, i) => (
        <li key={`${step.rule_id}-${i}`}>
          <div className={styles.citation}>{proofTitle(step)}</div>
          <code className={styles.ruleId}>{step.rule_id}</code>
          <div className={styles.formula}>{step.formula}</div>
          <div className={styles.stepOut}>
            <span className={styles.dim}>{L.output}</span> <code>{displayValue(step.output)}</code>
          </div>
        </li>
      ))}
    </ol>
  );
}

function EngineCard({ example, truth }: { example: DuelExample; truth: string | null }) {
  const fields = Object.entries(example.ground_truth ?? {}).filter(([k]) => k !== "primary_tax_brl");
  return (
    <section className={cx(styles.card, styles.engine)} aria-label={C.ENGINE_LABEL}>
      <header className={styles.cardHead}>
        <h4>{C.ENGINE_LABEL}</h4>
        <p className={styles.sub}>{C.ENGINE_SUB}</p>
      </header>
      <div className={styles.amount} data-testid="duel-engine-amount">
        {formatBrl(truth)}
      </div>
      <p className={styles.amountNote}>
        {C.ENGINE_AMOUNT_NOTE} (<code>primary_tax_brl</code>)
      </p>
      {fields.length > 0 && (
        <details className={styles.details}>
          <summary>{L.engineBreakdown(fields.length)}</summary>
          <KeyValueTable entries={fields} money />
        </details>
      )}
      {example.proof_dag.length > 0 && (
        <details className={styles.details}>
          <summary>{L.proofSteps(example.proof_dag.length)}</summary>
          <ProofSteps steps={example.proof_dag} />
        </details>
      )}
    </section>
  );
}

function errorSentence(result: SideResult): string | null {
  const e = result.errorCentavos;
  if (e === null) return null;
  if (e === 0) return C.ERROR_EXACT;
  return e > 0 ? C.ERROR_ABOVE : C.ERROR_BELOW;
}

function toleranceSentence(result: SideResult): string {
  if (result.verdict === "exact") return C.TOLERANCE_INSIDE;
  return result.verdict === "within_tolerance" ? C.TOLERANCE_INSIDE_NOT_EXACT : C.TOLERANCE_OUTSIDE;
}

function SideCard({
  arm,
  side,
  result,
  engineRuleIds,
  tolerance,
  runDate,
  runDateStatus,
  armRun,
}: {
  arm: ArmKey;
  side: DuelSide;
  result: SideResult;
  engineRuleIds: Set<string>;
  tolerance: Tolerance | null;
  runDate: Found | null;
  runDateStatus: RunDateStatus | null;
  armRun: { field: string; bag: Record<string, unknown> } | null;
}) {
  const raw = useMemo(() => prettyRaw(side.raw_text ?? ""), [side.raw_text]);
  const fields = Object.entries(side.predicted_fields ?? {});
  const cited = side.cited_rule_ids ?? [];
  const citedInProof = cited.filter((id) => engineRuleIds.has(id)).length;
  const hasAmount = result.verdict === "exact" || result.verdict === "within_tolerance" || result.verdict === "off";
  const finish = readFinishReason(side);
  const extras = extraFields(asBag(side), SIDE_BASE_KEYS, [...SIDE_SHOWN_KEYS, ...(finish ? [finish.field] : [])]);
  const armRunEntries = armRun ? Object.entries(armRun.bag) : [];
  const bounds = readCommitBounds(armRun);
  const tol = tolerance ? formatCentavos(tolerance.centavos) : null;
  const flagsAgree = recordedFlagsAgree(side, result.verdict, tolerance !== null);
  const truncated = asBag(side).raw_text_truncated_for_display === true;

  return (
    <section className={cx(styles.card, VERDICT_CLASS[result.verdict])} aria-label={ARM_LABEL[arm]} data-arm={arm}>
      <header className={styles.cardHead}>
        <h4>{ARM_LABEL[arm]}</h4>
        <p className={styles.sub}>{ARM_SUB[arm]}</p>
      </header>

      <div className={styles.amount} data-testid={`duel-${arm}-amount`}>
        {hasAmount ? formatBrl(side.predicted_tax_brl) : "\u2014"}
      </div>
      <div className={styles.verdictRow}>
        <VerdictBadge verdict={result.verdict} />
      </div>

      <dl className={styles.facts}>
        <div>
          <dt>{L.exactError}</dt>
          <dd data-testid={`duel-${arm}-error`}>
            {result.errorCentavos === null ? (
              "\u2014"
            ) : (
              <>
                <strong>{formatCentavos(result.errorCentavos, { signed: true })}</strong>
                <span className={styles.dim}> {errorSentence(result)}</span>
              </>
            )}
          </dd>
        </div>
        {tol && result.errorCentavos !== null && hasAmount && (
          <div>
            <dt>{L.toleranceCheck(tol)}</dt>
            <dd data-testid={`duel-${arm}-tolerance`}>{toleranceSentence(result)}</dd>
          </div>
        )}
        <div>
          <dt>{L.confidence}</dt>
          <dd>
            {side.confidence === null || side.confidence === undefined ? (
              "\u2014"
            ) : (
              <>
                {String(side.confidence)} <span className={styles.dim}>{C.CONFIDENCE_NOTE}</span>
              </>
            )}
          </dd>
        </div>
      </dl>

      {result.verdict === "unparseable" && <p className={styles.note}>{C.UNPARSEABLE_NOTE}</p>}
      {result.verdict === "abstained" && <p className={styles.note}>{C.ABSTAINED_NOTE}</p>}
      {result.verdict === "no_prediction" && <p className={styles.note}>{C.NO_PREDICTION_NOTE}</p>}
      {finish && finish.value === "length" && <p className={styles.note}>{C.FINISH_LENGTH_NOTE}</p>}
      {!result.consistent && <p className={cx(styles.note, styles.warn)}>{C.INCONSISTENT_NOTE}</p>}
      {flagsAgree === false && <p className={cx(styles.note, styles.warn)}>{C.FLAGS_DISAGREE_NOTE}</p>}

      <details className={styles.details} data-testid={`duel-${arm}-raw`}>
        <summary>
          {L.rawOutput}
          {raw.text ? ` (${(side.raw_text ?? "").length} ${L.characters})` : ""}
        </summary>
        {truncated && <p className={cx(styles.note, styles.warn)}>{C.RAW_TRUNCATED_NOTE}</p>}
        {raw.text ? (
          <>
            <pre className={styles.raw} tabIndex={0}>
              {raw.text}
            </pre>
            <p className={styles.dim}>{raw.isJson ? C.RAW_REINDENT_NOTE : C.RAW_AS_RECORDED_NOTE}</p>
          </>
        ) : (
          <p className={styles.note}>{C.EMPTY_RAW_NOTE}</p>
        )}
      </details>

      {cited.length > 0 && (
        <details className={styles.details}>
          <summary>{L.citedRules(cited.length, citedInProof)}</summary>
          <ul className={styles.chips}>
            {cited.map((id, i) => (
              <li key={`${id}-${i}`} className={engineRuleIds.has(id) ? styles.chipHit : undefined}>
                <code>{id}</code>
              </li>
            ))}
          </ul>
        </details>
      )}

      {fields.length > 0 && (
        <details className={styles.details}>
          <summary>{L.ownWorking(fields.length)}</summary>
          <KeyValueTable entries={fields} money />
        </details>
      )}

      <details className={styles.details}>
        <summary>Auditoria técnica e hash do prompt</summary>
        <dl className={styles.facts}>
          {finish && (
            <div>
              <dt>{L.finishReason}</dt>
              <dd data-testid={`duel-${arm}-finish`}>
                <FoundValue found={finish} />
              </dd>
            </div>
          )}
          <div>
            <dt>{L.runDate}</dt>
            <dd data-testid={`duel-${arm}-run-date`}>
              <RunDateValue found={runDate} status={runDateStatus} />
            </dd>
          </div>
          {bounds && (
            <div className={styles.factWide}>
              <dt>{C.COMMIT_BOUNDS_LABEL}</dt>
              <dd data-testid={`duel-${arm}-commit-bounds`}>
                <span className={styles.mono}>
                  {C.COMMIT_FIRST} {bounds.first ?? "\u2014"} / {C.COMMIT_LAST} {bounds.last ?? "\u2014"}
                </span>
                <span className={styles.dimBlock}>{C.COMMIT_BOUNDS_NOTE}</span>
              </dd>
            </div>
          )}
          <div className={styles.factWide}>
            <dt>{L.promptHash}</dt>
            <dd>
              <code className={styles.hash} data-testid={`duel-${arm}-prompt-hash`}>
                {side.prompt_sha256 || "\u2014"}
              </code>
              <span className={styles.dim}> sha256</span>
            </dd>
          </div>
        </dl>
        {extras.length > 0 && (
          <details className={styles.details} data-testid={`duel-${arm}-extras`}>
            <summary>{L.sideExtras(extras.length)}</summary>
            <ArtifactFields entries={extras} />
          </details>
        )}
        {armRunEntries.length > 0 && armRun && (
          <details className={styles.details} data-testid={`duel-${arm}-run`}>
            <summary>{L.armRun(armRunEntries.length)}</summary>
            <p className={styles.dim}>
              {L.field} <code>{armRun.field}</code>
            </p>
            <ArtifactFields entries={armRunEntries} />
          </details>
        )}
      </details>
    </section>
  );
}

function RunDateValue({ found, status }: { found: Found | null; status: RunDateStatus | null }) {
  if (found) return <FoundValue found={found} />;
  if (status) {
    return (
      <>
        <span className={styles.absent}>{C.RUN_DATE_NOT_RECORDED}</span>
        {status.status && (
          <span className={styles.dim}>
            {" "}
            (<code>{status.status}</code>)
          </span>
        )}
      </>
    );
  }
  return <span className={styles.absent}>{C.NOT_IN_ARTIFACT}</span>;
}

/** Artifact text that is not pt-BR copy of this module (exporter notes are written in English). */
function Verbatim({ text }: { text: string }) {
  return (
    <span className={styles.verbatim} lang="en">
      {text}
    </span>
  );
}

type ExampleMeta = { verdicts: Verdict[]; marks: string[]; tierRank: number };

function ExamplePicker({
  examples,
  meta,
  selected,
  onSelect,
}: {
  examples: DuelExample[];
  meta: ExampleMeta[];
  selected: number;
  onSelect: (i: number) => void;
}) {
  const orderedIndices = useMemo(() => {
    const idxs = examples.map((_, i) => i);
    idxs.sort((a, b) => {
      if (meta[a].tierRank !== meta[b].tierRank) return meta[a].tierRank - meta[b].tierRank;
      // Put dev_T6_0007 first among primary items when present so the cleanest contrast leads.
      if (examples[a].task_id === "dev_T6_0007") return -1;
      if (examples[b].task_id === "dev_T6_0007") return 1;
      return a - b;
    });
    return idxs;
  }, [examples, meta]);

  return (
    <ul className={styles.picker} aria-label={L.examples}>
      {orderedIndices.map((i) => {
        const ex = examples[i];
        return (
          <li key={ex.task_id}>
            <button
              type="button"
              className={cx(styles.pick, i === selected && styles.pickOn)}
              aria-pressed={i === selected}
              onClick={() => onSelect(i)}
            >
              <span className={styles.pickId}>{ex.task_id}</span>
              <span className={styles.pickMeta}>
                <span>{ex.as_of.slice(0, 4)}</span>
                <span className={styles.marks}>
                  {ARM_KEYS.map((arm, k) => (
                    <span
                      key={arm}
                      className={cx(styles.mark, VERDICT_CLASS[meta[i].verdicts[k]])}
                      title={`${ARM_LABEL[arm]}: ${VERDICT_LABEL[meta[i].verdicts[k]]}`}
                    >
                      <span aria-hidden="true">{VERDICT_MARK[meta[i].verdicts[k]]}</span>
                      <span className={styles.srOnly}>
                        {ARM_LABEL[arm]}: {VERDICT_LABEL[meta[i].verdicts[k]]}.
                      </span>
                    </span>
                  ))}
                </span>
              </span>
              {meta[i].marks.length > 0 && <span className={styles.pickNote}>{meta[i].marks.join(", ")}</span>}
            </button>
          </li>
        );
      })}
    </ul>
  );
}

type CountRow = { exact: number; near: number; wrong: number; noValue: number };

const fromLocal = (t: ReturnType<typeof tallyReplay>[ArmKey]): CountRow => ({
  exact: strictCount(t),
  near: t.within_tolerance,
  wrong: t.off,
  noValue: t.unparseable + t.abstained + t.no_prediction,
});

const fromRecorded = (t: RecordedTally[ArmKey]): CountRow => ({
  exact: t.centavo_exact,
  near: t.within_tolerance_not_exact,
  wrong: t.wrong,
  noValue: t.unparseable + t.abstained,
});

type Scope = { key: string; label: string; hint: string; n: number; local: boolean } & Record<ArmKey, CountRow>;

function MetricTable({
  n,
  tally,
  tolerance,
  curation,
  primaryMetric,
  metricNote,
}: {
  n: number;
  tally: ReturnType<typeof tallyReplay>;
  tolerance: Tolerance | null;
  curation: ReplayCuration | null;
  primaryMetric: string | null;
  metricNote: string | null;
}) {
  const tol = tolerance ? formatCentavos(tolerance.centavos) : null;
  const displayed: Scope = {
    key: "displayed",
    label: C.SCOPE_DISPLAYED,
    hint: C.SCOPE_DISPLAYED_HINT,
    n,
    local: true,
    closed_book: fromLocal(tally.closed_book),
    oracle_statute: fromLocal(tally.oracle_statute),
  };
  const recorded = (key: string, label: string, t: RecordedTally): Scope => ({
    key,
    label,
    hint: C.SCOPE_RECORDED_HINT,
    n: t.n,
    local: false,
    closed_book: fromRecorded(t.closed_book),
    oracle_statute: fromRecorded(t.oracle_statute),
  });
  const scopes: Scope[] = [
    displayed,
    ...(curation?.byTier ?? []).map(({ tier, tally: t }) =>
      recorded(`tier-${tier}`, C.SCOPE_TIER(C.TIER_LABEL[tier] ?? tier), t),
    ),
    ...(curation?.pool ? [recorded("pool", C.SCOPE_POOL, curation.pool)] : []),
  ];
  // The exporter's own tally of the displayed examples must match what this screen counts from the rows.
  const rec = curation?.displayed ?? null;
  const mismatch =
    rec !== null &&
    (rec.n !== n ||
      ARM_KEYS.some((arm) => {
        const a = fromLocal(tally[arm]);
        const b = fromRecorded(rec[arm]);
        return (
          a.exact !== b.exact ||
          a.noValue !== b.noValue ||
          (tol ? a.near !== b.near || a.wrong !== b.wrong : a.near + a.wrong !== b.near + b.wrong)
        );
      }));

  return (
    <section className={styles.metric} data-testid="duel-tally" aria-label={C.METRIC_HEADING}>
      <div className={styles.scroll} role="region" aria-label="Contagem por braço, tabela rolável" tabIndex={0}>
        <table className={styles.metricTable}>
          <caption>{C.METRIC_HEADING}</caption>
          <thead>
            <tr>
              <th scope="col">{C.METRIC_SCOPE}</th>
              <th scope="col">{L.arm}</th>
              <th scope="col">{C.METRIC_STRICT}</th>
              {tol && <th scope="col">{C.METRIC_TOLERANCE(tol)}</th>}
              <th scope="col">{C.METRIC_WRONG}</th>
              <th scope="col">{C.METRIC_NO_VALUE}</th>
              <th scope="col">{C.METRIC_TOTAL}</th>
            </tr>
          </thead>
          {scopes.map((scope) => (
            <tbody key={scope.key} data-scope={scope.key}>
              {ARM_KEYS.map((arm, i) => {
                const row = scope[arm];
                const id = scope.local ? `duel-tally-${arm}` : `duel-tally-${scope.key}-${arm}`;
                return (
                  <tr key={arm} data-arm={arm}>
                    {i === 0 && (
                      <th scope="rowgroup" rowSpan={ARM_KEYS.length} className={styles.scopeCell}>
                        {scope.label}
                        <span className={styles.dimBlock}>{scope.hint}</span>
                      </th>
                    )}
                    <th scope="row">{ARM_SHORT[arm]}</th>
                    <td data-testid={`${id}-strict`}>
                      <strong>{row.exact}</strong>
                    </td>
                    {tol && <td data-testid={`${id}-tolerance`}>{row.near}</td>}
                    <td>{tol ? row.wrong : row.wrong + row.near}</td>
                    <td>{row.noValue}</td>
                    <td>{scope.n}</td>
                  </tr>
                );
              })}
            </tbody>
          ))}
        </table>
      </div>
      {mismatch && (
        <p className={cx(styles.note, styles.warn)} data-testid="duel-tally-mismatch">
          {C.TALLY_MISMATCH_NOTE}
        </p>
      )}
      <ul className={styles.metricNotes}>
        <li>{C.METRIC_STRICT_HINT}</li>
        <li data-testid="duel-tolerance-note">
          {tol && tolerance ? C.METRIC_TOLERANCE_HINT(tol, tolerance.field) : C.METRIC_NO_TOLERANCE}
        </li>
        <li>{C.METRIC_NO_VALUE_HINT}</li>
        {primaryMetric && (
          <li>
            {C.PRIMARY_METRIC_NOTE}: <code>{primaryMetric}</code>
          </li>
        )}
        {metricNote && (
          <li>
            {C.ARTIFACT_NOTE_LABEL} (<code>metric_note</code>): <Verbatim text={metricNote} />
          </li>
        )}
        {curation?.poolDescription && (
          <li>
            {C.SCOPE_POOL} (<code>curation.pool.description</code>): <Verbatim text={curation.poolDescription} />
          </li>
        )}
        <li>{C.TALLY_NOTE}</li>
      </ul>
    </section>
  );
}

function PromptReproValue({ repro }: { repro: PromptReproduction | null }) {
  if (!repro) return <span className={styles.absent}>{C.NOT_IN_ARTIFACT}</span>;
  if (repro.verifiedAtExport !== true) return <span>{C.PROMPT_REPRO_NOT_VERIFIED}</span>;
  return (
    <>
      {C.PROMPT_REPRO_VERIFIED(repro.nHashesVerified)}
      {repro.materials && (
        <>
          {" "}
          {C.PROMPT_REPRO_FROM} <MaterialsLink file={repro.materials} />
        </>
      )}
    </>
  );
}

/** Static file published next to the replay artifact; a relative href keeps working under a base path. */
function MaterialsLink({ file }: { file: string }) {
  return (
    <a className={styles.link} href={`data/${file}`}>
      <code>{file}</code>
    </a>
  );
}

function tierName(tier: string): string {
  return C.TIER_LABEL[tier] ?? tier;
}

function CurationBlock({ curation, replayCuration }: { curation: ExampleCuration; replayCuration: ReplayCuration | null }) {
  const tierDef = curation.tier ? replayCuration?.tierDefinitions[curation.tier] : undefined;
  return (
    <section
      className={cx(styles.ann, curation.contestable && styles.annLegal)}
      role="note"
      data-testid="duel-curation"
      data-tier={curation.tier ?? undefined}
    >
      <h5>{curation.contestable ? C.LEGAL_HEADING : C.CURATION_HEADING}</h5>
      {curation.contestable && <p data-testid="duel-annotations-legal">{C.LEGAL_SOURCE_NOTE}</p>}
      {curation.tier && (
        <p>
          <span className={styles.dim}>{C.TIER_LABEL_HEADING}:</span> {tierName(curation.tier)}{" "}
          <code>{curation.tier}</code>
          {tierDef && (
            <span className={styles.dimBlock}>
              <Verbatim text={tierDef} />
            </span>
          )}
        </p>
      )}
      {curation.notes.length > 0 && (
        <ul className={styles.annList} data-testid="duel-curation-notes">
          {curation.notes.map((note, i) => (
            <li key={i}>{note}</li>
          ))}
        </ul>
      )}
      {curation.reviewed !== null && (
        <p>
          <span className={styles.dim}>{C.REVIEWED_LABEL}:</span> {C.REVIEWED_VALUE(curation.reviewed)}{" "}
          <span className={styles.dim}>
            ({L.field} <code>reviewed_by_tax_professional</code>)
          </span>
        </p>
      )}
      {curation.flags.length > 0 && (
        <details className={styles.details}>
          <summary>{C.FLAGS_SUMMARY(curation.flags.length)}</summary>
          <p className={styles.dim}>{C.FLAGS_NOTE}</p>
          <ul className={styles.annList}>
            {curation.flags.map((flag) => {
              const def = replayCuration?.flagDefinitions[flag];
              return (
                <li key={flag}>
                  <code>{flag}</code>
                  {def ? <Verbatim text={def} /> : <span className={styles.dim}>{C.NO_DEFINITION}</span>}
                </li>
              );
            })}
          </ul>
        </details>
      )}
      {curation.rest.length > 0 && (
        <details className={styles.details}>
          <summary>{C.CURATION_REST_SUMMARY(curation.rest.length)}</summary>
          <ArtifactFields entries={curation.rest} />
        </details>
      )}
    </section>
  );
}

export function DuelReplayPanel({ replay, artifactSha256, initialTaskId, className }: DuelReplayPanelProps) {
  const examples = useMemo(() => replay.examples ?? [], [replay.examples]);
  const headingId = useId();
  const [selected, setSelected] = useState(() => {
    const i = initialTaskId ? examples.findIndex((e) => e.task_id === initialTaskId) : 0;
    return i >= 0 ? i : 0;
  });
  const tolerance = useMemo(() => readTolerance(replay), [replay]);
  const tolCentavos = tolerance?.centavos ?? null;
  const tally = useMemo(() => tallyReplay({ examples }, tolCentavos), [examples, tolCentavos]);
  const meta = useMemo<ExampleMeta[]>(
    () =>
      examples.map((ex) => {
        const truth = truthTaxBrl(ex);
        const cur = readExampleCuration(ex);
        const marks: string[] = [];
        if (cur) {
          if (cur.contestable) marks.push(PICK_MARK.legal);
          else if (cur.tier && cur.tier !== "primary") marks.push(tierName(cur.tier).toLowerCase());
          else if (cur.notes.length > 0) marks.push(PICK_MARK.annotated);
        } else {
          const ann = readAnnotations(ex).annotations;
          if (ann.some((a) => a.legal)) marks.push(PICK_MARK.legal);
          else if (ann.length > 0) marks.push(PICK_MARK.annotated);
          for (const d of deriveNotes(ex)) marks.push(PICK_MARK[d]);
        }
        const tierRank = cur?.contestable ? 2 : cur?.tier === "primary" ? 0 : 1;
        return { verdicts: ARM_KEYS.map((arm) => evaluateSide(ex[arm], truth, tolCentavos).verdict), marks, tierRank };
      }),
    [examples, tolCentavos],
  );
  const example = examples[Math.min(selected, examples.length - 1)];
  const statusOk = replay.status === RECORDED_REPLAY_STATUS;

  const top = asBag(replay);
  const runDate = readReplayRunDate(replay);
  const runDateStatus = readRunDateStatus(replay);
  const curation = readReplayCuration(replay);
  const repro = readPromptReproduction(replay);
  const primaryMetric = typeof top.primary_metric === "string" ? top.primary_metric : null;
  const metricNote = typeof top.metric_note === "string" ? top.metric_note : null;
  const replayAnn = readAnnotations(replay);
  const replayExtras = extraFields(top, REPLAY_BASE_KEYS, [
    ...replayAnn.consumed,
    ...(tolerance ? [tolerance.field] : []),
    ...(runDate ? [runDate.field] : []),
    ...(runDateStatus ? [runDateStatus.field] : []),
    ...(curation ? ["curation"] : []),
    ...(repro ? ["prompt_reproduction"] : []),
    ...(primaryMetric ? ["primary_metric"] : []),
    ...(metricNote ? ["metric_note"] : []),
    // Per-arm run records are shown inside each arm card.
    ...fullyShownArmContainers(replay),
  ]);

  return (
    <section className={cx(styles.root, className)} aria-labelledby={headingId} data-testid="duel-replay-panel">
      <header className={styles.top}>
        <div className={styles.compactHead}>
          <h3 id={headingId}>{C.DUEL_TITLE}</h3>
          <p className={styles.compactMeta} data-testid="duel-caveat">
            <strong>{C.DUEL_CAVEAT_LEAD}</strong>{" "}
            <code>{replay.model_id}</code> (split <code>{replay.split}</code>, sem chamada ao vivo).
          </p>
        </div>
        {!statusOk && (
          <p className={cx(styles.caveat, styles.warn)} role="note">
            {C.DUEL_UNEXPECTED_STATUS} <code>{displayValue(replay.status)}</code>
          </p>
        )}
      </header>

      {examples.length === 0 || !example ? (
        <p className={styles.note} data-testid="duel-empty">
          {C.EMPTY_REPLAY_NOTE}
        </p>
      ) : (
        <>
          <ExamplePicker examples={examples} meta={meta} selected={selected} onSelect={setSelected} />
          <ExampleView
            key={example.task_id}
            replay={replay}
            example={example}
            tolerance={tolerance}
            runDateStatus={runDateStatus}
            replayCuration={curation}
            repro={repro}
          />
        </>
      )}

      <details className={cx(styles.details, styles.detailsFlat)} data-testid="duel-audit-drawer">
        <summary>
          Auditoria completa do replay: contagem por braço ({tally.n} casos), curadoria e proveniência
        </summary>
        <div className={styles.auditInner}>
          <div className={styles.caveat} role="note">
            <p>
              <strong>{C.DUEL_CAVEAT_LEAD}</strong> {C.DUEL_CAVEAT}
            </p>
            <p>{C.DUEL_REFERENCE_NOTE}</p>
          </div>
          {examples.length > 0 && (
            <MetricTable
              n={tally.n}
              tally={tally}
              tolerance={tolerance}
              curation={curation}
              primaryMetric={primaryMetric}
              metricNote={metricNote}
            />
          )}
          <dl className={styles.meta} aria-label={C.PROVENANCE_HEADING} data-testid="duel-provenance">
          <div>
            <dt>{L.model}</dt>
            <dd>
              <code>{replay.model_id}</code>
            </dd>
          </div>
          <div>
            <dt>{L.split}</dt>
            <dd>{replay.split}</dd>
          </div>
          <div>
            <dt>{L.seed}</dt>
            <dd>{replay.seed}</dd>
          </div>
          <div>
            <dt>{L.promptVariant}</dt>
            <dd>{replay.prompt_variant}</dd>
          </div>
          <div>
            <dt>{L.status}</dt>
            <dd>
              <code>{displayValue(replay.status)}</code>
            </dd>
          </div>
          <div>
            <dt>{L.runDate}</dt>
            <dd data-testid="duel-run-date">
              <RunDateValue found={runDate} status={runDateStatus} />
            </dd>
          </div>
          <div>
            <dt>{L.tolerance}</dt>
            <dd data-testid="duel-tolerance">
              {tolerance ? (
                <>
                  ± {formatCentavos(tolerance.centavos)}{" "}
                  <span className={styles.dim}>
                    ({L.field} <code>{tolerance.field}</code>)
                  </span>
                </>
              ) : (
                <span className={styles.absent}>{C.NOT_IN_ARTIFACT}</span>
              )}
            </dd>
          </div>
          <div>
            <dt>{C.PROMPT_REPRO_LABEL}</dt>
            <dd data-testid="duel-prompt-repro">
              <PromptReproValue repro={repro} />
            </dd>
          </div>
          {artifactSha256 && (
            <div>
              <dt>{L.replayArtifact}</dt>
              <dd>
                <code className={styles.hash} title={`sha256 ${artifactSha256}`}>
                  {shortHash(artifactSha256, 12)}
                </code>
                <span className={styles.dim}> sha256</span>
              </dd>
            </div>
          )}
        </dl>
        {!runDate && !runDateStatus && <p className={styles.dim}>{C.RUN_DATE_ABSENT_NOTE}</p>}
        {!runDate && runDateStatus?.note && (
          <details className={cx(styles.details, styles.detailsFlat)} data-testid="duel-run-date-note">
            <summary>{C.RUN_DATE_NOTE_SUMMARY}</summary>
            <p>
              <Verbatim text={runDateStatus.note} />
            </p>
          </details>
        )}
        {curation && (
          <details className={cx(styles.details, styles.detailsFlat)} data-testid="duel-replay-curation">
            <summary>{C.REPLAY_CURATION_HEADING}</summary>
            <div className={styles.stack}>
              {curation.selectionRule && (
                <p>
                  <span className={styles.dim}>
                    {C.SELECTION_RULE_LABEL} (<code>curation.selection_rule</code>):
                  </span>{" "}
                  <Verbatim text={curation.selectionRule} />
                </p>
              )}
              {curation.disclaimer && (
                <p>
                  <span className={styles.dim}>
                    {C.ARTIFACT_NOTE_LABEL} (<code>curation.disclaimer</code>):
                  </span>{" "}
                  <Verbatim text={curation.disclaimer} />
                </p>
              )}
              {curation.reviewed !== null && (
                <p>
                  <span className={styles.dim}>{C.REVIEWED_LABEL}:</span> {C.REVIEWED_VALUE(curation.reviewed)}{" "}
                  <span className={styles.dim}>
                    ({L.field} <code>curation.reviewed_by_tax_professional</code>)
                  </span>
                </p>
              )}
              {curation.rest.length > 0 && <ArtifactFields entries={curation.rest} />}
            </div>
          </details>
        )}
        {replayAnn.annotations.length > 0 && (
          <section className={styles.ann} role="note" data-testid="duel-replay-annotations">
            <h4>{C.ANNOTATIONS_HEADING}</h4>
            <p className={styles.dim}>{C.ANNOTATIONS_SOURCE_NOTE}</p>
            <AnnotationList items={replayAnn.annotations} />
          </section>
        )}
        {repro?.note && (
          <details className={cx(styles.details, styles.detailsFlat)} data-testid="duel-prompt-repro-note">
            <summary>
              {C.PROMPT_REPRO_LABEL}: {C.ARTIFACT_NOTE_LABEL.toLowerCase()}
            </summary>
            <p>
              <Verbatim text={repro.note} />
            </p>
            <p className={styles.dim}>{C.PROMPT_REPRO_LIMIT}</p>
          </details>
        )}
        {replayExtras.length > 0 && (
          <details className={cx(styles.details, styles.detailsFlat)} data-testid="duel-replay-extras">
            <summary>{L.replayExtras(replayExtras.length)}</summary>
            <ArtifactFields entries={replayExtras} />
          </details>
        )}
        </div>
      </details>
    </section>
  );
}

function ExampleView({
  replay,
  example,
  tolerance,
  runDateStatus,
  replayCuration,
  repro,
}: {
  replay: DuelReplay;
  example: DuelExample;
  tolerance: Tolerance | null;
  runDateStatus: RunDateStatus | null;
  replayCuration: ReplayCuration | null;
  repro: PromptReproduction | null;
}) {
  const truth = truthTaxBrl(example);
  const engineRuleIds = useMemo(() => new Set(example.proof_dag.map((s) => s.rule_id)), [example.proof_dag]);
  const curation = readExampleCuration(example);
  const ann = readAnnotations(example);
  const hasLegalAnnotation = ann.annotations.some((a) => a.legal);
  // The artifact's own curation supersedes the observations this screen would derive from base fields.
  const derived = curation ? [] : deriveNotes(example).filter((d) => !(d === "premise_rule" && hasLegalAnnotation));
  const extras = extraFields(asBag(example), EXAMPLE_BASE_KEYS, [...ann.consumed, ...(curation ? ["curation"] : [])]);

  return (
    <article className={styles.example} data-testid="duel-example" data-task-id={example.task_id}>
      <header className={styles.exHead}>
        <h4>
          <code>{example.task_id}</code>
        </h4>
        <dl className={styles.meta}>
          <div>
            <dt>{L.asOf}</dt>
            <dd>{example.as_of}</dd>
          </div>
          <div>
            <dt>{L.transactionValue}</dt>
            <dd>{formatBrl(example.transaction_value_brl)}</dd>
          </div>
          <div>
            <dt>{L.family}</dt>
            <dd>
              <code>{example.family}</code>
            </dd>
          </div>
        </dl>
      </header>

      {curation &&
        (curation.contestable ? (
          <CurationBlock curation={curation} replayCuration={replayCuration} />
        ) : (
          <details className={cx(styles.details, styles.detailsFlat)}>
            <summary>Notas de curadoria deste exemplo ({tierName(curation.tier ?? "primary")})</summary>
            <CurationBlock curation={curation} replayCuration={replayCuration} />
          </details>
        ))}
      <Annotations items={ann.annotations} testId="duel-annotations" />

      {derived.length > 0 && (
        <section className={cx(styles.ann, styles.annDerived)} role="note" data-testid="duel-derived-notes">
          <h5>{C.DERIVED_HEADING}</h5>
          <p className={styles.dim}>{C.DERIVED_SOURCE_NOTE}</p>
          <ul className={styles.annList}>
            {derived.map((d) => (
              <li key={d} data-derived={d}>
                {DERIVED_NOTE[d]}
                {d === "premise_rule" && (
                  <span className={styles.annMeta}>
                    <code>{PREMISE_RULE_ID}</code>
                  </span>
                )}
              </li>
            ))}
          </ul>
        </section>
      )}

      <div className={styles.grid}>
        <EngineCard example={example} truth={truth} />
        {ARM_KEYS.map((arm) => (
          <SideCard
            key={arm}
            arm={arm}
            side={example[arm]}
            result={evaluateSide(example[arm], truth, tolerance?.centavos ?? null)}
            engineRuleIds={engineRuleIds}
            tolerance={tolerance}
            runDate={readSideRunDate(replay, arm, example[arm])}
            runDateStatus={runDateStatus}
            armRun={readArmRun(replay, arm)}
          />
        ))}
      </div>

      <HumanSignoffBar taskId={example.task_id} asOf={example.as_of} truth={truth} />

      <details className={styles.details}>
        <summary>{L.taskPrompt}</summary>
        <p className={styles.dim}>{C.PROMPT_NOTE}</p>
        {repro?.materials ? (
          <p className={styles.dim}>
            {C.PROMPT_HASH_NOTE_MATERIALS} <MaterialsLink file={repro.materials} />. {C.PROMPT_REPRO_LIMIT}
          </p>
        ) : (
          <p className={styles.dim}>{C.PROMPT_HASH_NOTE}</p>
        )}
        <pre className={styles.raw} tabIndex={0} lang="pt-BR">
          {example.prompt_pt}
        </pre>
        <KeyValueTable entries={Object.entries(example.facts ?? {})} money />
      </details>

      {extras.length > 0 && (
        <details className={styles.details} data-testid="duel-example-extras">
          <summary>{L.exampleExtras(extras.length)}</summary>
          <ArtifactFields entries={extras} />
        </details>
      )}
    </article>
  );
}

function HumanSignoffBar({
  taskId,
  asOf,
  truth,
}: {
  taskId: string;
  asOf: string;
  truth: string | null;
}) {
  const [decisions, setDecisions] = useState<Record<string, { status: "approved" | "escalated"; at: string }>>({});
  const [copied, setCopied] = useState(false);
  const current = decisions[taskId] ?? null;

  const record = (status: "approved" | "escalated") => {
    setCopied(false);
    setDecisions((prev) => ({
      ...prev,
      [taskId]: { status, at: new Date().toISOString().replace(/\.\d+Z$/, "Z") },
    }));
  };

  const handleCopy = () => {
    if (!current) return;
    const summary = [
      `Somi Fiscal — Registro local de decisão humana`,
      `Tarefa: ${taskId} (data-base ${asOf})`,
      `Referência do motor: ${formatBrl(truth)}`,
      `Decisão: ${current.status === "approved" ? "Aprovar referência do motor" : "Escalar para contador"}`,
      `Registrado em: ${current.at}`,
    ].join("\n");
    if (typeof navigator !== "undefined" && navigator.clipboard?.writeText) {
      navigator.clipboard.writeText(summary).then(
        () => setCopied(true),
        () => setCopied(false),
      );
    }
  };

  return (
    <section className={styles.signoff} data-testid="human-signoff-card" aria-label="Decisão humana e revisão contábil">
      <div className={styles.signoffCopy}>
        <span className={styles.signoffEyebrow}>VALIDAÇÃO HUMANA</span>
        <p>O sistema mostra a referência do motor e o desvio do modelo; o profissional decide.</p>
      </div>
      <div className={styles.signoffActions}>
        <button
          type="button"
          data-testid="signoff-approve"
          aria-pressed={current?.status === "approved"}
          className={cx(styles.signoffBtn, current?.status === "approved" && styles.signoffBtnApproveOn)}
          onClick={() => record("approved")}
        >
          Aprovar referência
        </button>
        <button
          type="button"
          data-testid="signoff-escalate"
          aria-pressed={current?.status === "escalated"}
          className={cx(styles.signoffBtn, current?.status === "escalated" && styles.signoffBtnEscalateOn)}
          onClick={() => record("escalated")}
        >
          Escalar para contador
        </button>
      </div>
      {current && (
        <div className={styles.signoffReceipt} role="status" data-testid="signoff-status">
          <span>
            <strong>
              {current.status === "approved" ? "Aprovado para revisão" : "Escalado para contador"}
            </strong>{" "}
            · <code>{taskId}</code> · {formatBrl(truth)} · <span className={styles.mono}>{current.at}</span>
          </span>
          <button type="button" className={styles.copyBtn} onClick={handleCopy}>
            {copied ? "Copiado" : "Copiar registro"}
          </button>
        </div>
      )}
    </section>
  );
}

export default DuelReplayPanel;
