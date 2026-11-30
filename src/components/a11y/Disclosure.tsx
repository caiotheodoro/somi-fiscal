/** @jsxRuntime automatic */
"use client";

import { useId, useState, type ReactNode } from "react";

export type DisclosureProps = {
  /** Button text. Keep it specific: "Saída bruta do modelo", not "Ver mais". */
  summary: ReactNode;
  children: ReactNode;
  defaultOpen?: boolean;
  /** Controlled mode. */
  open?: boolean;
  onToggle?: (open: boolean) => void;
  /** Heading level wrapping the button so it appears in the heading outline. */
  headingLevel?: 2 | 3 | 4 | 5 | 6;
  /** Language of the revealed content when it is not Portuguese (e.g. "en"). */
  contentLang?: string;
  className?: string;
};

/**
 * Show/hide region (raw model output, prompt text, proof-step inputs).
 * Button + aria-expanded + aria-controls; collapsed content uses `hidden`, so
 * it is removed from the tab order and from the accessibility tree.
 */
export function Disclosure({
  summary,
  children,
  defaultOpen = false,
  open,
  onToggle,
  headingLevel,
  contentLang,
  className,
}: DisclosureProps) {
  const [internal, setInternal] = useState(defaultOpen);
  const isOpen = open ?? internal;
  const panelId = useId();

  const toggle = () => {
    const next = !isOpen;
    if (open === undefined) setInternal(next);
    onToggle?.(next);
  };

  const button = (
    <button
      type="button"
      className="a11y-disclosure__button"
      aria-expanded={isOpen}
      aria-controls={panelId}
      onClick={toggle}
    >
      <span className="a11y-disclosure__chevron" aria-hidden="true">
        ▸
      </span>
      <span>{summary}</span>
    </button>
  );
  const Heading = headingLevel ? (`h${headingLevel}` as const) : null;

  return (
    <div className={className}>
      {Heading ? <Heading style={{ margin: 0, font: "inherit" }}>{button}</Heading> : button}
      <div id={panelId} hidden={!isOpen} lang={contentLang}>
        {children}
      </div>
    </div>
  );
}
