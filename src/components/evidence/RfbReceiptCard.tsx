import * as React from "react";
import type { EvidenceData } from "@/lib/types";
import { ArtifactDetails, githubCommitUrl } from "./ArtifactDetails";
import { ArtifactHash } from "./ArtifactHash";
import { formatInt, readNumber, readString, receiptVerdict, type ReceiptVerdict } from "./format";
import styles from "./evidence.module.css";

export type RfbReceipt = EvidenceData["rfb_receipt"];

export type RfbReceiptCardProps = {
  receipt: RfbReceipt;
  /** contabench engine provenance (evidence.json → engine). Optional: not in the EvidenceData type. */
  engine?: { repo: string; commit: string };
  /** Hide the stratum/field breakdown for narrow placements. */
  compact?: boolean;
  className?: string;
};

const VERDICT_COPY: Record<ReceiptVerdict, { title: string; tone: string }> = {
  agrees: { title: "Sem divergências nos vetores comparados", tone: "ok" },
  discrepancies: { title: "Divergências encontradas", tone: "bad" },
  not_live: { title: "Execução offline — não é evidência de concordância com a Receita", tone: "warn" },
  empty: { title: "Nenhum vetor comparado", tone: "warn" },
};

/**
 * Summary of the contabench × RFB differential-fuzz receipt.
 * Every number rendered comes from the `receipt` prop; nothing is hardcoded.
 * Scope is stated next to the result: fields compared, and what is NOT covered.
 */
export function RfbReceiptCard({ receipt, engine, compact = false, className }: RfbReceiptCardProps) {
  const verdict = receiptVerdict(receipt);
  const copy = VERDICT_COPY[verdict];
  const uncompared = receipt.n_vectors - receipt.n_compared;
  const sourcePath = readString(receipt, "source_path");
  const seed = readNumber(receipt, "seed");
  const nc = receipt.negative_control;
  const ncDisc = readNumber(nc, "discrepancies");
  const ncCompared = readNumber(nc, "n_compared");
  const ncMutation = readString(nc, "mutation");
  const strata = Object.entries(receipt.compared_by_stratum ?? {});

  return (
    <section
      className={[styles.card, styles[`card_${copy.tone}`], className ?? ""].filter(Boolean).join(" ")}
      data-testid="rfb-receipt-card"
      data-receipt-verdict={verdict}
      aria-label="Recibo da conferência com a calculadora da Receita Federal"
    >
      <header className={styles.cardHeader}>
        <p className={styles.eyebrow}>Conferência com a calculadora RTC da Receita Federal</p>
        <h3 className={styles.cardTitle}>{copy.title}</h3>
      </header>

      <dl className={styles.stats}>
        <div>
          <dt>Divergências</dt>
          <dd data-testid="rfb-n-discrepancies">{formatInt(receipt.n_discrepancies)}</dd>
        </div>
        <div>
          <dt>Vetores comparados</dt>
          <dd data-testid="rfb-n-compared">{formatInt(receipt.n_compared)}</dd>
        </div>
        <div>
          <dt>Vetores gerados</dt>
          <dd data-testid="rfb-n-vectors">{formatInt(receipt.n_vectors)}</dd>
        </div>
        <div>
          <dt>Tolerância</dt>
          <dd>R$ {receipt.tolerance_brl.replace(".", ",")}</dd>
        </div>
      </dl>

      {uncompared > 0 ? (
        <p className={styles.muted} data-testid="rfb-uncompared">
          {formatInt(uncompared)} vetores gerados não entraram na comparação; o motivo está no recibo de origem, não
          neste resumo.
        </p>
      ) : null}

      {!compact ? (
        <dl className={styles.kv}>
          <div>
            <dt>Campos comparados</dt>
            <dd>
              {receipt.fields_compared.map((f) => (
                <code key={f} className={styles.chip}>
                  {f}
                </code>
              ))}
            </dd>
          </div>
          {strata.length > 0 ? (
            <div>
              <dt>Por estrato</dt>
              <dd>
                {strata.map(([name, n]) => (
                  <span key={name} className={styles.chip}>
                    {name}: {formatInt(n)}
                  </span>
                ))}
              </dd>
            </div>
          ) : null}
          <div>
            <dt>Calculadora</dt>
            <dd>
              <code className={styles.path}>{receipt.rfb_repo}</code>{" "}
              <ArtifactHash
                value={receipt.rfb_commit_sha}
                kind="git"
                href={githubCommitUrl(receipt.rfb_repo, receipt.rfb_commit_sha)}
                copyable={false}
              />
            </dd>
          </div>
          <div>
            <dt>Base de dados RFB</dt>
            <dd>
              {receipt.rfb_db_version.version} ({receipt.rfb_db_version.date.slice(0, 10)})
            </dd>
          </div>
          {engine ? (
            <div>
              <dt>Motor</dt>
              <dd>
                <code className={styles.path}>{engine.repo}</code>{" "}
                <ArtifactHash
                  value={engine.commit}
                  kind="git"
                  href={githubCommitUrl(engine.repo, engine.commit)}
                  copyable={false}
                />
              </dd>
            </div>
          ) : null}
        </dl>
      ) : null}

      {ncDisc !== undefined ? (
        <p className={styles.note} data-testid="rfb-negative-control">
          <strong>Controle negativo:</strong> com uma mutação proposital
          {ncMutation ? (
            <>
              {" "}
              (<span lang="en">{ncMutation}</span>)
            </>
          ) : null}
          , o mesmo teste acusou {formatInt(ncDisc)} divergências
          {ncCompared !== undefined ? <> em {formatInt(ncCompared)} vetores comparados</> : null}. Ou seja, o teste é
          capaz de falhar.
        </p>
      ) : null}

      <div className={styles.notCovered} data-testid="rfb-not-covered">
        <h4 className={styles.subTitle}>Fora do escopo desta conferência</h4>
        {receipt.not_covered.length > 0 ? (
          <ul>
            {receipt.not_covered.map((item) => (
              <li key={item} lang="en">
                {item}
              </li>
            ))}
          </ul>
        ) : (
          <p className={styles.muted}>O recibo não lista exclusões; isso não significa cobertura total.</p>
        )}
      </div>

      <ArtifactDetails
        title="Recibo de origem"
        path={sourcePath}
        sha256={receipt.sha256}
        repo={engine?.repo}
        commit={engine?.commit}
        meta={[
          { label: "Modo", value: <code className={styles.path}>{receipt.mode}</code> },
          ...(seed !== undefined ? [{ label: "Seed", value: String(seed) }] : []),
        ]}
      >
        <p className={styles.muted}>
          Comparação feita contra uma instância da calculadora open-source publicada pela Receita Federal, no commit
          indicado. Não é uma certificação nem um parecer da Receita.
        </p>
      </ArtifactDetails>
    </section>
  );
}
