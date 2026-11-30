/** @jsxRuntime automatic */
import type { HTMLAttributes, ReactNode } from "react";
import {
  FISCAL_GLOSSARY,
  MISSING_VALUE_TEXT,
  brlMachineValue,
  formatBrlExact,
  isFiscalTerm,
  type FiscalTerm,
} from "./ptBR";

/* Server-renderable semantic wrappers: no hooks, no "use client". */

export type ForeignTextProps = HTMLAttributes<HTMLElement> & {
  /** BCP 47 tag. Defaults to English: proof formulas and raw model output. */
  lang?: string;
  /** Render as block (<div>) or preformatted (<pre>) instead of <span>. */
  as?: "span" | "div" | "pre" | "code" | "p";
  children: ReactNode;
};

/**
 * Marks a passage that is NOT Portuguese so screen readers switch voice
 * (WCAG 3.1.2). The page is `lang="pt-BR"`; engine `formula` strings are
 * English and model raw output may be either.
 */
export function ForeignText({ lang = "en", as = "span", children, ...rest }: ForeignTextProps) {
  const Tag = as;
  return (
    <Tag {...rest} lang={lang}>
      {children}
    </Tag>
  );
}

export type FiscalAbbrProps = {
  /** Abbreviation as displayed. Unknown terms need an explicit `title`. */
  term: FiscalTerm | (string & {});
  /** Overrides the glossary expansion. */
  title?: string;
  /** Also print the expansion on first use: "CBS (Contribuição sobre…)". */
  expand?: boolean;
};

/**
 * <abbr> with the Portuguese expansion. `title` is not reachable by keyboard
 * or touch, so set `expand` on the first occurrence in each view.
 * Unknown term without title renders plain text (no invented expansion).
 */
export function FiscalAbbr({ term, title, expand = false }: FiscalAbbrProps) {
  const expansion = title ?? (isFiscalTerm(term) ? FISCAL_GLOSSARY[term] : undefined);
  if (!expansion) return <>{term}</>;
  return (
    <>
      <abbr className="a11y-abbr" title={expansion}>
        {term}
      </abbr>
      {expand ? ` (${expansion})` : null}
    </>
  );
}

export type MoneyProps = {
  /** Engine Decimal string, e.g. "30751.22". Never a float. */
  value: string | null | undefined;
  className?: string;
};

/**
 * Exact BRL amount: `<data value="30751.22">R$ 30.751,22</data>`.
 * No aria-label: screen readers already read "R$ 30.751,22" correctly in a
 * pt-BR document, and a label would hide the real text from braille/translate.
 * Missing values render an em dash with a spoken equivalent, never "R$ 0,00".
 */
export function Money({ value, className }: MoneyProps) {
  const machine = brlMachineValue(value);
  const classes = className ? `a11y-num ${className}` : "a11y-num";
  if (machine === undefined) {
    return (
      <span className={classes}>
        <span aria-hidden="true">—</span>
        <span className="a11y-sr-only">{MISSING_VALUE_TEXT}</span>
      </span>
    );
  }
  return (
    <data className={classes} value={machine}>
      {formatBrlExact(value)}
    </data>
  );
}

export type StatusTone = "ok" | "warn" | "danger" | "info" | "neutral";

const TONE_GLYPH: Record<StatusTone, string> = {
  ok: "✓",
  warn: "▲",
  danger: "✕",
  info: "ℹ",
  neutral: "•",
};

export type StatusLabelProps = {
  tone: StatusTone;
  /** The visible text carries the meaning; tone only reinforces it. */
  children: ReactNode;
  /** Spoken prefix when the text alone is ambiguous, e.g. "Cobertura:". */
  srPrefix?: string;
  className?: string;
};

/**
 * Status pill that never relies on colour alone (WCAG 1.4.1): text + shape
 * glyph + border. The glyph is decorative for AT.
 */
export function StatusLabel({ tone, children, srPrefix, className }: StatusLabelProps) {
  const classes = ["a11y-status", `a11y-status--${tone}`, className ?? ""].filter(Boolean).join(" ");
  return (
    <span className={classes}>
      <span aria-hidden="true">{TONE_GLYPH[tone]}</span>
      {srPrefix ? <span className="a11y-sr-only">{srPrefix} </span> : null}
      <span>{children}</span>
    </span>
  );
}

export type ScrollRegionProps = {
  /** Accessible name, e.g. "Tabela comparativa 2025–2033". */
  label: string;
  children: ReactNode;
  className?: string;
};

/**
 * Horizontally scrollable wrapper for wide tables. It is focusable and named
 * so keyboard users can scroll it (WCAG 2.1.1) — an overflow container with
 * no focusable child is otherwise unreachable.
 */
export function ScrollRegion({ label, children, className }: ScrollRegionProps) {
  return (
    <div
      className={className ? `a11y-scroll-region ${className}` : "a11y-scroll-region"}
      role="region"
      aria-label={label}
      tabIndex={0}
    >
      {children}
    </div>
  );
}
