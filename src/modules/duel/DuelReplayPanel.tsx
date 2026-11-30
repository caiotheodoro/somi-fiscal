"use client";

// The default React import keeps the classic JSX transform working under vitest (no project vitest config).
import React, { useId, useMemo, useState } from "react";
import type { DuelExample, DuelReplay, DuelSide, ProofStep } from "@/lib/types";
import {
  ABSTAINED_NOTE,
  ARM_LABEL,
  ARM_SUB,
  DUEL_CAVEAT,
  DUEL_CAVEAT_LEAD,
  DUEL_TITLE,
  DUEL_UNEXPECTED_STATUS,
  EMPTY_RAW_NOTE,
  EMPTY_REPLAY_NOTE,
  ENGINE_AMOUNT_NOTE,
  ENGINE_LABEL,
  ENGINE_SUB,
  ERROR_ABOVE,
  ERROR_BELOW,
  ERROR_EXACT,
  INCONSISTENT_NOTE,
  L,
  NO_PREDICTION_NOTE,
  PROMPT_NOTE,
  RAW_REINDENT_NOTE,
  TALLY_NOTE,
  UNPARSEABLE_NOTE,
  VERDICT_LABEL,
} from "./copy";
import {
  ARM_KEYS,
  RECORDED_REPLAY_STATUS,
  displayValue,
  evaluateSide,
  formatBrl,
  formatCentavos,
  prettyRaw,
  shortHash,
  tallyReplay,
  truthTaxBrl,
  type ArmKey,
  type SideResult,
  type Verdict,
} from "./duelMath";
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
  off: styles.bad,
  abstained: styles.neutral,
  unparseable: styles.bad,
  no_prediction: styles.neutral,
};

const VERDICT_MARK: Record<Verdict, string> = {
  exact: "\u2713",
  off: "\u2717",
  abstained: "\u2013",
  unparseable: "!",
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

function proofTitle(step: ProofStep): string {
  if (step.rule_id === "LC214_ART47_SPLIT_PAYMENT_CREDIT") {
    return "Crédito condicionado à extinção do débito anterior — premissa do cenário, não split payment em operação";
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
    <section className={cx(styles.card, styles.engine)} aria-label={ENGINE_LABEL}>
      <header className={styles.cardHead}>
        <h4>{ENGINE_LABEL}</h4>
        <p className={styles.sub}>{ENGINE_SUB}</p>
      </header>
      <div className={styles.amount} data-testid="duel-engine-amount">
        {formatBrl(truth)}
      </div>
      <p className={styles.amountNote}>
        {ENGINE_AMOUNT_NOTE} (<code>primary_tax_brl</code>)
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
  if (e === 0) return ERROR_EXACT;
  return e > 0 ? ERROR_ABOVE : ERROR_BELOW;
}

function SideCard({
  arm,
  side,
  result,
  engineRuleIds,
}: {
  arm: ArmKey;
  side: DuelSide;
  result: SideResult;
  engineRuleIds: Set<string>;
}) {
  const raw = useMemo(() => prettyRaw(side.raw_text ?? ""), [side.raw_text]);
  const fields = Object.entries(side.predicted_fields ?? {});
  const cited = side.cited_rule_ids ?? [];
  const citedInProof = cited.filter((id) => engineRuleIds.has(id)).length;
  const hasAmount = result.verdict === "exact" || result.verdict === "off";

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
        <div>
          <dt>{L.confidence}</dt>
          <dd>{side.confidence === null || side.confidence === undefined ? "\u2014" : String(side.confidence)}</dd>
        </div>
        <div>
          <dt>{L.promptHash}</dt>
          <dd>
            <code className={styles.hash} data-testid={`duel-${arm}-prompt-hash`}>
              {side.prompt_sha256 || "\u2014"}
            </code>
            <span className={styles.dim}> sha256</span>
          </dd>
        </div>
      </dl>

      {result.verdict === "unparseable" && <p className={styles.note}>{UNPARSEABLE_NOTE}</p>}
      {result.verdict === "abstained" && <p className={styles.note}>{ABSTAINED_NOTE}</p>}
      {result.verdict === "no_prediction" && <p className={styles.note}>{NO_PREDICTION_NOTE}</p>}
      {!result.consistent && <p className={cx(styles.note, styles.warn)}>{INCONSISTENT_NOTE}</p>}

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

      <details className={styles.details} data-testid={`duel-${arm}-raw`}>
        <summary>
          {L.rawOutput}
          {raw.text ? ` (${(side.raw_text ?? "").length} ${L.characters})` : ""}
        </summary>
        {raw.text ? (
          <>
            <pre className={styles.raw} tabIndex={0}>
              {raw.text}
            </pre>
            {raw.isJson && <p className={styles.dim}>{RAW_REINDENT_NOTE}</p>}
          </>
        ) : (
          <p className={styles.note}>{EMPTY_RAW_NOTE}</p>
        )}
      </details>
    </section>
  );
}

function ExamplePicker({
  examples,
  selected,
  onSelect,
}: {
  examples: DuelExample[];
  selected: number;
  onSelect: (i: number) => void;
}) {
  return (
    <ul className={styles.picker} aria-label={L.examples}>
      {examples.map((ex, i) => {
        const truth = truthTaxBrl(ex);
        const verdicts = ARM_KEYS.map((arm) => evaluateSide(ex[arm], truth).verdict);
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
                {ex.as_of.slice(0, 4)}
                <span className={styles.dots}>
                  {ARM_KEYS.map((arm, k) => (
                    <span
                      key={arm}
                      className={cx(styles.dot, VERDICT_CLASS[verdicts[k]])}
                      title={`${ARM_LABEL[arm]}: ${VERDICT_LABEL[verdicts[k]]}`}
                    >
                      <span className={styles.srOnly}>
                        {ARM_LABEL[arm]}: {VERDICT_LABEL[verdicts[k]]}.
                      </span>
                    </span>
                  ))}
                </span>
              </span>
            </button>
          </li>
        );
      })}
    </ul>
  );
}

export function DuelReplayPanel({ replay, artifactSha256, initialTaskId, className }: DuelReplayPanelProps) {
  const examples = replay.examples ?? [];
  const headingId = useId();
  const [selected, setSelected] = useState(() => {
    const i = initialTaskId ? examples.findIndex((e) => e.task_id === initialTaskId) : 0;
    return i >= 0 ? i : 0;
  });
  const tally = useMemo(() => tallyReplay({ examples }), [examples]);
  const example = examples[Math.min(selected, examples.length - 1)];
  const statusOk = replay.status === RECORDED_REPLAY_STATUS;

  return (
    <section className={cx(styles.root, className)} aria-labelledby={headingId} data-testid="duel-replay-panel">
      <header className={styles.top}>
        <h3 id={headingId}>{DUEL_TITLE}</h3>
        <p className={styles.caveat} role="note" data-testid="duel-caveat">
          <strong>{DUEL_CAVEAT_LEAD}</strong> {DUEL_CAVEAT}
        </p>
        {!statusOk && (
          <p className={cx(styles.caveat, styles.warn)} role="note">
            {DUEL_UNEXPECTED_STATUS} <code>{displayValue(replay.status)}</code>
          </p>
        )}
        <dl className={styles.meta}>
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
          {artifactSha256 && (
            <div>
              <dt>{L.replayArtifact}</dt>
              <dd>
                <code className={styles.hash} title={`sha256 ${artifactSha256}`}>
                  {shortHash(artifactSha256, 12)}
                </code>
              </dd>
            </div>
          )}
        </dl>
      </header>

      {examples.length === 0 || !example ? (
        <p className={styles.note} data-testid="duel-empty">
          {EMPTY_REPLAY_NOTE}
        </p>
      ) : (
        <>
          <div className={styles.tally} data-testid="duel-tally">
            {ARM_KEYS.map((arm) => (
              <p key={arm}>
                <span className={styles.dim}>{ARM_LABEL[arm]}:</span>{" "}
                <strong>
                  {tally[arm].exact} {L.of} {tally.n}
                </strong>{" "}
                {L.exact}
              </p>
            ))}
            <p className={styles.dim}>{TALLY_NOTE}</p>
          </div>

          <ExamplePicker examples={examples} selected={selected} onSelect={setSelected} />

          <ExampleView key={example.task_id} example={example} />
        </>
      )}
    </section>
  );
}

function ExampleView({ example }: { example: DuelExample }) {
  const truth = truthTaxBrl(example);
  const engineRuleIds = useMemo(() => new Set(example.proof_dag.map((s) => s.rule_id)), [example.proof_dag]);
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

      <div className={styles.grid}>
        <EngineCard example={example} truth={truth} />
        {ARM_KEYS.map((arm) => (
          <SideCard
            key={arm}
            arm={arm}
            side={example[arm]}
            result={evaluateSide(example[arm], truth)}
            engineRuleIds={engineRuleIds}
          />
        ))}
      </div>

      <details className={styles.details}>
        <summary>{L.taskPrompt}</summary>
        <p className={styles.dim}>{PROMPT_NOTE}</p>
        <pre className={styles.raw} tabIndex={0} lang="pt-BR">
          {example.prompt_pt}
        </pre>
        <KeyValueTable entries={Object.entries(example.facts ?? {})} money />
      </details>
    </article>
  );
}

export default DuelReplayPanel;
