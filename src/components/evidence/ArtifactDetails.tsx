import * as React from "react";
import { ArtifactHash } from "./ArtifactHash";
import styles from "./evidence.module.css";

export type ArtifactMeta = { label: string; value: React.ReactNode };

export type ArtifactDetailsProps = {
  /** Human name, e.g. "Recibo do fuzzing diferencial RFB". */
  title: string;
  /** Path of the artifact inside its repository, e.g. "public/data/evidence.json". */
  path?: string;
  /** sha256 of the artifact as recorded by the generator. */
  sha256?: string;
  /** Source repository ("owner/name") and commit the artifact was generated from. */
  repo?: string;
  commit?: string;
  /** Extra key/value rows (split, seed, n_items, …). */
  meta?: ArtifactMeta[];
  /** Shell command a reader can run to re-check the hash, e.g. "sha256sum public/data/evidence.json". */
  verifyCommand?: string;
  /** Start expanded. */
  defaultOpen?: boolean;
  children?: React.ReactNode;
  className?: string;
};

export function githubCommitUrl(repo: string | undefined, commit: string | undefined): string | undefined {
  if (!repo || !commit) return undefined;
  if (!/^[\w.-]+\/[\w.-]+$/.test(repo) || !/^[0-9a-f]{7,40}$/.test(commit)) return undefined;
  return `https://github.com/${repo}/commit/${commit}`;
}

/** Collapsible provenance block: where a number came from and how to re-check it. */
export function ArtifactDetails({
  title,
  path,
  sha256,
  repo,
  commit,
  meta,
  verifyCommand,
  defaultOpen = false,
  children,
  className,
}: ArtifactDetailsProps) {
  return (
    <details
      className={[styles.details, className ?? ""].filter(Boolean).join(" ")}
      open={defaultOpen}
      data-testid="artifact-details"
    >
      <summary className={styles.detailsSummary}>
        <span className={styles.detailsTitle}>{title}</span>
        {sha256 ? <ArtifactHash value={sha256} copyable={false} /> : <span className={styles.muted}>sem hash registrado</span>}
      </summary>
      <dl className={styles.kv}>
        {path ? (
          <div>
            <dt>Arquivo</dt>
            <dd>
              <code className={styles.path}>{path}</code>
            </dd>
          </div>
        ) : null}
        {sha256 ? (
          <div>
            <dt>Hash</dt>
            <dd>
              <ArtifactHash value={sha256} />
            </dd>
          </div>
        ) : null}
        {repo ? (
          <div>
            <dt>Repositório</dt>
            <dd>
              <code className={styles.path}>{repo}</code>
            </dd>
          </div>
        ) : null}
        {commit ? (
          <div>
            <dt>Commit</dt>
            <dd>
              <ArtifactHash value={commit} kind="git" href={githubCommitUrl(repo, commit)} />
            </dd>
          </div>
        ) : null}
        {(meta ?? []).map((m) => (
          <div key={m.label}>
            <dt>{m.label}</dt>
            <dd>{m.value}</dd>
          </div>
        ))}
      </dl>
      {verifyCommand ? (
        <p className={styles.muted}>
          Para conferir: <code className={styles.path}>{verifyCommand}</code>
        </p>
      ) : null}
      {children}
    </details>
  );
}
