/** @jsxRuntime automatic */
"use client";

import { useId, type ChangeEvent, type ReactNode } from "react";
import { clampIndex } from "./roving";
import { yearValueText } from "./ptBR";

export type YearSliderProps = {
  /** Visible label, e.g. "Ano de referência". */
  label: ReactNode;
  /** Ascending list of selectable years (from presets.json `years`). */
  years: readonly number[];
  value: number;
  onChange: (year: number) => void;
  /**
   * Short spoken note per year (e.g. a coverage label such as
   * "Alíquota estimada"). Must come from data; nothing is invented here.
   */
  describeYear?: (year: number) => string | undefined;
  /** Extra help text id(s) to attach, e.g. the estimated-rates caveat. */
  describedBy?: string;
  className?: string;
};

/**
 * Year selector on a NATIVE range input: arrows, Home/End, PageUp/PageDown
 * and touch dragging come from the browser. Adds what the native control
 * lacks: Portuguese value text, visible value, tick labels, and previous/next
 * buttons as a non-drag alternative (WCAG 2.2 — 2.5.7 Dragging Movements).
 *
 * The slider is index-based so non-contiguous year lists still work.
 */
export function YearSlider({
  label,
  years,
  value,
  onChange,
  describeYear,
  describedBy,
  className,
}: YearSliderProps) {
  const id = useId();
  const inputId = `${id}-input`;
  const listId = `${id}-ticks`;
  const count = years.length;
  const found = years.indexOf(value);
  const index = found === -1 ? 0 : found;
  const year = years[index];

  if (count === 0 || year === undefined) return null;

  const go = (i: number) => {
    const next = years[clampIndex(i, count)];
    if (next !== undefined && next !== year) onChange(next);
  };
  const atStart = index === 0;
  const atEnd = index === count - 1;

  return (
    <div className={className ? `a11y-year-slider ${className}` : "a11y-year-slider"}>
      <label htmlFor={inputId}>{label}</label>
      <div className="a11y-year-slider__row">
        {/* aria-disabled (not disabled) keeps focus when the edge is reached. */}
        <button
          type="button"
          className="a11y-step-button"
          aria-label="Ano anterior"
          aria-disabled={atStart || undefined}
          onClick={() => go(index - 1)}
        >
          <span aria-hidden="true">‹</span>
        </button>
        <input
          id={inputId}
          type="range"
          min={0}
          max={count - 1}
          step={1}
          value={index}
          list={listId}
          aria-valuetext={yearValueText(year, index, count, describeYear?.(year))}
          aria-describedby={describedBy}
          onChange={(event: ChangeEvent<HTMLInputElement>) => go(Number(event.target.value))}
        />
        <button
          type="button"
          className="a11y-step-button"
          aria-label="Próximo ano"
          aria-disabled={atEnd || undefined}
          onClick={() => go(index + 1)}
        >
          <span aria-hidden="true">›</span>
        </button>
        {/* Decorative for AT: the same value is exposed via aria-valuetext. */}
        <output htmlFor={inputId} className="a11y-year-slider__value" aria-hidden="true">
          {year}
        </output>
      </div>
      <datalist id={listId}>
        {years.map((y, i) => (
          <option key={y} value={i} label={String(y)} />
        ))}
      </datalist>
    </div>
  );
}
