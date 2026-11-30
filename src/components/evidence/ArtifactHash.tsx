"use client";

import * as React from "react";
import { isGitSha, isSha256, shortHash } from "./format";
import styles from "./evidence.module.css";

export type ArtifactHashProps = {
  /** Full hash value (sha256 hex or git commit sha). Always kept in the DOM in full. */
  value: string;
  /** "sha256" (default) or "git". Only affects the prefix label and validation. */
  kind?: "sha256" | "git";
  /** Optional link, e.g. a GitHub commit URL. */
  href?: string;
  /** Hide the copy button (e.g. in dense tables). */
  copyable?: boolean;
  className?: string;
};

/** Abbreviated, copyable hash. Malformed values are shown in full and flagged, never hidden. */
export function ArtifactHash({ value, kind = "sha256", href, copyable = true, className }: ArtifactHashProps) {
  const [copied, setCopied] = React.useState(false);
  const wellFormed = kind === "sha256" ? isSha256(value) : isGitSha(value);
  const text = wellFormed ? shortHash(value, kind === "git" ? 7 : 8, kind === "git" ? 0 : 6) : value;

  const onCopy = React.useCallback(() => {
    const clip = typeof navigator !== "undefined" ? navigator.clipboard : undefined;
    if (!clip) return;
    clip.writeText(value).then(
      () => {
        setCopied(true);
        window.setTimeout(() => setCopied(false), 1500);
      },
      () => setCopied(false),
    );
  }, [value]);

  const code = (
    <code className={styles.hashCode} title={value} data-full-hash={value}>
      {text}
    </code>
  );

  return (
    <span
      className={[styles.hash, wellFormed ? "" : styles.hashInvalid, className ?? ""].filter(Boolean).join(" ")}
      data-hash-kind={kind}
      data-hash-valid={wellFormed ? "true" : "false"}
    >
      <span className={styles.hashKind}>{kind === "git" ? "commit" : "sha256"}</span>
      {href ? (
        <a href={href} target="_blank" rel="noreferrer noopener">
          {code}
        </a>
      ) : (
        code
      )}
      {!wellFormed ? <span className={styles.hashWarn}>formato inesperado</span> : null}
      {copyable ? (
        <button type="button" className={styles.copyButton} onClick={onCopy} aria-label={`Copiar ${kind} completo`}>
          {copied ? "copiado" : "copiar"}
        </button>
      ) : null}
    </span>
  );
}
