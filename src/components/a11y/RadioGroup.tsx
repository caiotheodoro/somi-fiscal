/** @jsxRuntime automatic */
"use client";

import { useId, type ReactNode } from "react";

export type RadioOption<T extends string> = {
  value: T;
  label: ReactNode;
  /** Optional secondary line, linked with aria-describedby. */
  description?: ReactNode;
  disabled?: boolean;
};

export type RadioGroupProps<T extends string> = {
  /** Visible group label (rendered as <legend>). */
  legend: ReactNode;
  /** Hide the legend visually but keep it as the group's accessible name. */
  hideLegend?: boolean;
  /** Form field name; defaults to a generated one. */
  name?: string;
  options: readonly RadioOption<T>[];
  value: T;
  onChange: (value: T) => void;
  className?: string;
};

/**
 * Single-choice selector built on NATIVE radios inside fieldset/legend
 * (preset selection, duel example selection, arm selection).
 * Native radios give arrow-key navigation, a single tab stop, form
 * semantics and correct announcements ("opção 2 de 5") without ARIA.
 */
export function RadioGroup<T extends string>({
  legend,
  hideLegend = false,
  name,
  options,
  value,
  onChange,
  className,
}: RadioGroupProps<T>) {
  const autoName = useId();
  const groupName = name ?? autoName;
  return (
    <fieldset className={className ? `a11y-radio-group ${className}` : "a11y-radio-group"}>
      <legend className={hideLegend ? "a11y-sr-only" : undefined}>{legend}</legend>
      <div className="a11y-radio-options">
        {options.map((option, index) => {
          const descId = option.description ? `${groupName}-desc-${index}` : undefined;
          return (
            <label key={option.value} className="a11y-radio-option">
              <input
                type="radio"
                name={groupName}
                value={option.value}
                checked={option.value === value}
                disabled={option.disabled}
                aria-describedby={descId}
                onChange={() => onChange(option.value)}
              />
              <span>
                {option.label}
                {option.description ? (
                  <>
                    <br />
                    <small id={descId}>{option.description}</small>
                  </>
                ) : null}
              </span>
            </label>
          );
        })}
      </div>
    </fieldset>
  );
}
