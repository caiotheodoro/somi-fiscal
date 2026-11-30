import * as React from "react";
import type { DuelReplay, EvalScorecard, EvidenceData } from "@/lib/types";
import { ArtifactHash } from "./ArtifactHash";
import { formatInt, readString } from "./format";
import styles from "./evidence.module.css";

export type CaveatKind = "pilot" | "estimate" | "hypothetical" | "replay" | "scope" | "info";

const KIND_LABEL: Record<CaveatKind, string> = {
  pilot: "Piloto",
  estimate: "Estimativa",
  hypothetical: "Hipotético",
  replay: "Replay gravado",
  scope: "Escopo",
  info: "Nota",
};

export type CaveatCardProps = {
  kind: CaveatKind;
  title: string;
  children?: React.ReactNode;
  /** Machine status string from the artifact, shown verbatim. */
  status?: string;
  /** Artifact path the caveat refers to. */
  source?: string;
  className?: string;
};

/** Generic caveat block. Rendered as a note (role="note"), not an alert: it is context, not an error. */
export function CaveatCard({ kind, title, children, status, source, className }: CaveatCardProps) {
  return (
    <aside
      role="note"
      className={[styles.caveat, styles[`caveat_${kind}`], className ?? ""].filter(Boolean).join(" ")}
      data-testid="caveat-card"
      data-caveat-kind={kind}
    >
      <p className={styles.caveatKind}>{KIND_LABEL[kind]}</p>
      <h4 className={styles.caveatTitle}>{title}</h4>
      <div className={styles.caveatBody}>{children}</div>
      {status || source ? (
        <p className={styles.caveatFoot}>
          {status ? <code className={styles.path}>{status}</code> : null}
          {status && source ? " · " : null}
          {source ? <code className={styles.path}>{source}</code> : null}
        </p>
      ) : null}
    </aside>
  );
}

/** eval-scorecard.json: pilot rows on dev/val_cal only; not confirmatory. */
export function PilotEvalCaveat({ scorecard, className }: { scorecard: EvalScorecard; className?: string }) {
  const rows = scorecard.rows;
  const splits = Array.from(new Set(rows.map((r) => r.split))).sort();
  const usesTest = splits.some((sp) => sp.startsWith("test"));
  const models = new Set(rows.map((r) => r.model_id)).size;
  const sizes = rows.map((r) => r.n_items);
  const minN = sizes.length ? Math.min(...sizes) : 0;
  const maxN = sizes.length ? Math.max(...sizes) : 0;
  const withUnparseable = rows.filter((r) => r.n_unparseable > 0).length;
  return (
    <CaveatCard
      kind="pilot"
      title="Resultados de piloto, não confirmatórios"
      status={scorecard.status}
      source="public/data/eval-scorecard.json"
      className={className}
    >
      <p>
        Estas linhas vêm de execuções de piloto nos splits {splits.join(", ") || "—"}
        {usesTest ? "" : "; o split de teste não aparece neste artefato"}. Servem para mostrar o comportamento do
        pipeline, não para ranquear modelos.
      </p>
      <ul>
        <li>
          {formatInt(rows.length)} execuções, {formatInt(models)} {models === 1 ? "modelo" : "modelos"},{" "}
          {minN === maxN ? formatInt(minN) : `${formatInt(minN)}–${formatInt(maxN)}`} itens por execução.
        </li>
        <li>
          {formatInt(withUnparseable)} de {formatInt(rows.length)} execuções tiveram respostas não interpretáveis, que
          são contadas como erro (sem reparo de JSON).
        </li>
      </ul>
      {scorecard.warning ? (
        <blockquote className={styles.quote} lang="en">
          {scorecard.warning}
        </blockquote>
      ) : null}
    </CaveatCard>
  );
}

/** duel-replay.json: real recorded runs replayed, not a live model call. */
export function ReplayCaveat({ replay, className }: { replay: DuelReplay; className?: string }) {
  return (
    <CaveatCard
      kind="replay"
      title="Respostas reais gravadas, reproduzidas aqui"
      status={replay.status}
      source="public/data/duel-replay.json"
      className={className}
    >
      <p>
        O duelo mostra respostas gravadas do modelo <code className={styles.path}>{replay.model_id}</code> (split{" "}
        {replay.split}, seed {replay.seed}, variante de prompt {replay.prompt_variant}). Nenhum modelo é chamado ao vivo
        nesta tela; {formatInt(replay.examples.length)} exemplos não representam o desempenho geral do modelo.
      </p>
    </CaveatCard>
  );
}

export type RateScheduleLike = Record<string, unknown>;

/** presets.json → rate_schedule: post-2026 reference rates are estimates passed as parameters, not settled law. */
export function ReferenceRateCaveat({ rateSchedule, className }: { rateSchedule: RateScheduleLike; className?: string }) {
  const label = readString(rateSchedule, "label");
  const scheduleId = readString(rateSchedule, "schedule_id");
  return (
    <CaveatCard
      kind="estimate"
      title="Alíquotas de referência após 2026 são estimativas"
      status={[label, scheduleId].filter(Boolean).join(" / ") || undefined}
      source="public/data/presets.json"
      className={className}
    >
      <p>
        As alíquotas de referência de CBS e IBS usadas nos anos marcados como “Alíquota estimada” são tratadas aqui
        como estimativas, não como lei definitiva. O motor as recebe como um cronograma versionado e explícito; os
        valores mudam se as alíquotas finais forem outras. A
        conferência com a calculadora da Receita cobre a aritmética, não a correção dessas alíquotas.
      </p>
    </CaveatCard>
  );
}

/** scenario-vectors.json: cash-timing arithmetic is a what-if, not a statement about split payment being in force. */
export function ScenarioCaveat({ warning, className }: { warning?: string; className?: string }) {
  return (
    <CaveatCard
      kind="hypothetical"
      title="Simulação hipotética de fluxo de caixa"
      source="public/data/scenario-vectors.json"
      className={className}
    >
      <p>
        Os percentuais de retenção e os prazos são parâmetros escolhidos por você. O resultado é aritmética de prazo
        sobre esses parâmetros; não afirma que o split payment esteja em vigor, nem quando ou como ele se aplicará à
        sua operação.
      </p>
      {warning ? (
        <blockquote className={styles.quote} lang="en">
          {warning}
        </blockquote>
      ) : null}
    </CaveatCard>
  );
}

/** evidence.json → baseline_measurement_card: synthetic dev split floor arms. */
export function BaselineCardCaveat({
  card,
  className,
}: {
  card: EvidenceData["baseline_measurement_card"];
  className?: string;
}) {
  const arms = Object.keys(card.arms).sort();
  return (
    <CaveatCard
      kind="scope"
      title="Baselines medidos em dados sintéticos"
      source={readString(card, "source_path")}
      className={className}
    >
      <p>
        Os baselines foram medidos no split {card.split} (seed {card.seed}): {formatInt(card.n_items)} itens em{" "}
        {formatInt(card.n_trajectories)} trajetórias sintéticas. O braço <code className={styles.path}>oracle_engine</code>{" "}
        é o próprio motor que gera o gabarito, então seu acerto total é por construção, não uma medida independente.
      </p>
      <p>
        Braços: {arms.map((a) => (
          <code key={a} className={styles.chip}>
            {a}
          </code>
        ))}
      </p>
      <p>
        <ArtifactHash value={card.sha256} />
      </p>
    </CaveatCard>
  );
}
