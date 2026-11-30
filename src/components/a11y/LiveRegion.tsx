/** @jsxRuntime automatic */
"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from "react";

export type Politeness = "polite" | "assertive";
export type Announce = (message: string, politeness?: Politeness) => void;

const AnnouncerContext = createContext<Announce | null>(null);

/** Zero-width suffix toggled so an identical message is announced again. */
const REPEAT_MARK = "\u200b";

export type AnnouncerProviderProps = {
  children: ReactNode;
  /** Message is cleared after this many ms so it is not re-read on navigation. */
  clearAfterMs?: number;
};

/**
 * Mount ONCE near the root (inside <body>). The two live regions are present
 * in the DOM from first paint — regions injected together with their text are
 * not announced reliably.
 *
 * Use "polite" for results of user actions (year changed, CSV exported,
 * replay loaded). Reserve "assertive" for errors that block the task
 * (NF-e XML rejected). Never announce on every slider tick: announce the
 * settled value.
 */
export function AnnouncerProvider({ children, clearAfterMs = 6000 }: AnnouncerProviderProps) {
  const [polite, setPolite] = useState("");
  const [assertive, setAssertive] = useState("");
  const timers = useRef<{ polite?: ReturnType<typeof setTimeout>; assertive?: ReturnType<typeof setTimeout> }>({});

  useEffect(() => {
    const t = timers.current;
    return () => {
      if (t.polite) clearTimeout(t.polite);
      if (t.assertive) clearTimeout(t.assertive);
    };
  }, []);

  const announce = useCallback<Announce>(
    (message, politeness = "polite") => {
      const set = politeness === "assertive" ? setAssertive : setPolite;
      set((prev) => (prev === message ? message + REPEAT_MARK : message));
      const t = timers.current;
      if (t[politeness]) clearTimeout(t[politeness]);
      if (clearAfterMs > 0) {
        t[politeness] = setTimeout(() => set(""), clearAfterMs);
      }
    },
    [clearAfterMs],
  );

  const value = useMemo(() => announce, [announce]);

  return (
    <AnnouncerContext.Provider value={value}>
      {children}
      <div className="a11y-sr-only" role="status" aria-live="polite" aria-atomic="true">
        {polite}
      </div>
      <div className="a11y-sr-only" role="alert" aria-live="assertive" aria-atomic="true">
        {assertive}
      </div>
    </AnnouncerContext.Provider>
  );
}

const noop: Announce = () => {};

/**
 * Returns a stable `announce(message, politeness?)`. Outside a provider it is
 * a no-op, so modules stay usable in isolation and in tests.
 */
export function useAnnounce(): Announce {
  return useContext(AnnouncerContext) ?? noop;
}

export type LiveStatusProps = {
  /** Text to announce whenever it changes. Empty string announces nothing. */
  message: string;
  politeness?: Politeness;
  /** Render the text visibly instead of screen-reader only. */
  visible?: boolean;
  className?: string;
};

/**
 * Local, declarative live region for a status that also belongs on screen
 * (e.g. "Exibindo 2027 — 12 passos de prova"). Keep it mounted; change only
 * `message`.
 */
export function LiveStatus({ message, politeness = "polite", visible = false, className }: LiveStatusProps) {
  const classes = [visible ? "" : "a11y-sr-only", className ?? ""].filter(Boolean).join(" ");
  return (
    <div
      className={classes || undefined}
      role={politeness === "assertive" ? "alert" : "status"}
      aria-live={politeness}
      aria-atomic="true"
    >
      {message}
    </div>
  );
}
