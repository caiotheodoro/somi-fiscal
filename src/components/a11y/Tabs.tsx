/** @jsxRuntime automatic */
"use client";

import { useCallback, useId, useRef, useState, type KeyboardEvent, type ReactNode } from "react";
import { nextRovingIndex } from "./roving";

export type TabItem = {
  /** Stable id, safe for use in DOM ids (letters, digits, "-", "_"). */
  id: string;
  label: ReactNode;
  panel: ReactNode;
  disabled?: boolean;
};

export type TabsProps = {
  /** Accessible name of the tablist, e.g. "Seções do simulador". */
  label: string;
  tabs: readonly TabItem[];
  /** Controlled selection. */
  selectedId?: string;
  defaultSelectedId?: string;
  onSelect?: (id: string) => void;
  /**
   * "automatic": arrow keys select as they focus (APG default; use when
   * panels render instantly). "manual": arrows move focus, Enter/Space selects
   * (use when a panel is expensive or triggers a fetch).
   */
  activation?: "automatic" | "manual";
  /** Keep inactive panels mounted (hidden) to preserve their state. */
  keepMounted?: boolean;
  className?: string;
};

/**
 * WAI-ARIA Authoring Practices tabs.
 * Keyboard: Tab enters on the selected tab, ← → move (wrap), Home/End jump,
 * Tab again goes to the panel (focusable so its content can be scrolled/read).
 */
export function Tabs({
  label,
  tabs,
  selectedId,
  defaultSelectedId,
  onSelect,
  activation = "automatic",
  keepMounted = false,
  className,
}: TabsProps) {
  const baseId = useId();
  const firstEnabled = tabs.find((t) => !t.disabled)?.id ?? tabs[0]?.id;
  const [internal, setInternal] = useState<string | undefined>(defaultSelectedId ?? firstEnabled);
  const requested = selectedId ?? internal;
  const current = tabs.some((t) => t.id === requested && !t.disabled) ? requested : firstEnabled;
  const buttons = useRef<Array<HTMLButtonElement | null>>([]);

  const select = useCallback(
    (id: string) => {
      if (selectedId === undefined) setInternal(id);
      onSelect?.(id);
    },
    [onSelect, selectedId],
  );

  const onKeyDown = (event: KeyboardEvent<HTMLButtonElement>, index: number) => {
    if (event.altKey || event.ctrlKey || event.metaKey) return;
    const next = nextRovingIndex(event.key, index, tabs.length, {
      orientation: "horizontal",
      loop: true,
      isDisabled: (i) => Boolean(tabs[i]?.disabled),
    });
    if (next === null) return;
    event.preventDefault();
    buttons.current[next]?.focus();
    if (activation === "automatic" && next !== index) select(tabs[next].id);
  };

  const tabDomId = (id: string) => `${baseId}-tab-${id}`;
  const panelDomId = (id: string) => `${baseId}-panel-${id}`;

  return (
    <div className={className}>
      <div role="tablist" aria-label={label} aria-orientation="horizontal" className="a11y-tablist">
        {tabs.map((tab, index) => {
          const selected = tab.id === current;
          return (
            <button
              key={tab.id}
              ref={(el) => {
                buttons.current[index] = el;
              }}
              type="button"
              role="tab"
              id={tabDomId(tab.id)}
              className="a11y-tab"
              aria-selected={selected}
              aria-controls={selected || keepMounted ? panelDomId(tab.id) : undefined}
              aria-disabled={tab.disabled || undefined}
              tabIndex={selected ? 0 : -1}
              onClick={() => {
                if (!tab.disabled) select(tab.id);
              }}
              onKeyDown={(event) => onKeyDown(event, index)}
            >
              {tab.label}
            </button>
          );
        })}
      </div>
      {tabs.map((tab) => {
        const selected = tab.id === current;
        if (!selected && !keepMounted) return null;
        return (
          <div
            key={tab.id}
            role="tabpanel"
            id={panelDomId(tab.id)}
            aria-labelledby={tabDomId(tab.id)}
            hidden={!selected}
            tabIndex={0}
          >
            {tab.panel}
          </div>
        );
      })}
    </div>
  );
}
