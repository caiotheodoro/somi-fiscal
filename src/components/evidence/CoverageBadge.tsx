import * as React from "react";
import type { Coverage } from "@/lib/types";
import {
  TONE_EXPLANATION,
  TONE_GLYPH,
  coverageEntries,
  coverageTone,
  type CoverageTone,
} from "./coverage";
import styles from "./evidence.module.css";

export type CoverageBadgeProps = {
  /** Label exactly as exported by the engine, e.g. `row.coverage.cbs_ibs_is_arithmetic`. */
  label: string;
  /** Optional dimension prefix, e.g. "Aritmética CBS/IBS/IS". */
  dimension?: string;
  /** Override the tone inferred from the label. Avoid unless the label is non-standard. */
  tone?: CoverageTone;
  size?: "sm" | "md";
  className?: string;
};

export function CoverageBadge({ label, dimension, tone, size = "md", className }: CoverageBadgeProps) {
  const resolved = tone ?? coverageTone(label);
  const classes = [styles.badge, styles[`tone_${resolved}`], size === "sm" ? styles.badgeSm : "", className ?? ""]
    .filter(Boolean)
    .join(" ");
  return (
    <span className={classes} data-coverage-tone={resolved} title={TONE_EXPLANATION[resolved]}>
      <span className={styles.badgeGlyph} aria-hidden="true">
        {TONE_GLYPH[resolved]}
      </span>
      {dimension ? <span className={styles.badgeDimension}>{dimension}:</span> : null}
      <span>{label}</span>
    </span>
  );
}

export type CoverageSummaryProps = {
  coverage: Coverage;
  /** Show the engine's scope note under the badges (default true). */
  showScopeNote?: boolean;
  size?: "sm" | "md";
  className?: string;
};

/** The three coverage dimensions of a preset row, plus the engine's scope note. */
export function CoverageSummary({ coverage, showScopeNote = true, size = "md", className }: CoverageSummaryProps) {
  return (
    <div className={[styles.coverageSummary, className ?? ""].filter(Boolean).join(" ")} data-testid="coverage-summary">
      <ul className={styles.badgeList} aria-label="Cobertura da evidência">
        {coverageEntries(coverage).map((e) => (
          <li key={e.dimension}>
            <CoverageBadge label={e.label} dimension={e.dimensionLabel} tone={e.tone} size={size} />
          </li>
        ))}
      </ul>
      {showScopeNote && coverage.scope_note ? <p className={styles.scopeNote}>{coverage.scope_note}</p> : null}
    </div>
  );
}

/** Legend explaining every tone; useful once per page next to a table of badges. */
export function CoverageLegend({ className }: { className?: string }) {
  const rows: Array<{ tone: CoverageTone; label: string }> = [
    { tone: "rfb_checked", label: "Método comparado com Receita" },
    { tone: "statutory", label: "Alíquota estatutária" },
    { tone: "estimated", label: "Alíquota estimada" },
    { tone: "own_model", label: "Modelo próprio" },
  ];
  return (
    <dl className={[styles.legend, className ?? ""].filter(Boolean).join(" ")} data-testid="coverage-legend">
      {rows.map((r) => (
        <div key={r.tone} className={styles.legendRow}>
          <dt>
            <CoverageBadge label={r.label} tone={r.tone} size="sm" />
          </dt>
          <dd>{TONE_EXPLANATION[r.tone]}</dd>
        </div>
      ))}
    </dl>
  );
}
