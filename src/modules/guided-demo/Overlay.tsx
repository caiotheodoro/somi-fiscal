"use client";

import { useEffect, useState } from "react";
import type { Actor } from "./scenes";
import styles from "./GuidedDemoPlayer.module.css";

export interface Rect {
  x: number;
  y: number;
  width: number;
  height: number;
}

export interface CursorState {
  who: Actor;
  x: number;
  y: number;
  pressing: boolean;
}

export interface OverlayState {
  focus: { rect: Rect; turn: boolean } | null;
  tieOut: { rects: Rect[]; breakAt?: number } | null;
  cursor: CursorState | null;
  visto: Rect | null;
}

export const restingPoint = (rect: Rect): { x: number; y: number } => ({
  x: rect.x + rect.width - Math.min(18, rect.width * 0.16),
  y: rect.y + rect.height - Math.min(10, rect.height * 0.2),
});

function TieOut({ rects, breakAt }: { rects: Rect[]; breakAt?: number }) {
  const points = rects.map((r) => ({ x: r.x + r.width / 2, y: r.y + r.height + 8 }));
  return (
    <svg className={styles.tieout} width="100%" height="100%" aria-hidden="true">
      {points.slice(1).map((to, i) => {
        const from = points[i];
        const broken = breakAt === i + 1;
        return (
          <path
            key={i}
            className={broken ? `${styles.tie} ${styles.tieBroken}` : styles.tie}
            pathLength={1}
            d={`M ${from.x} ${from.y} L ${to.x} ${to.y}`}
          />
        );
      })}
      {points.map((p, i) => (
        <circle
          key={i}
          className={breakAt === i ? `${styles.knot} ${styles.knotBroken}` : styles.knot}
          cx={p.x}
          cy={p.y}
          r={4}
        />
      ))}
      {rects.map((r, i) => (
        <rect
          key={`c-${i}`}
          className={breakAt === i ? `${styles.cell} ${styles.cellBroken}` : styles.cell}
          x={r.x - 2}
          y={r.y - 2}
          width={r.width + 4}
          height={r.height + 4}
          rx={10}
        />
      ))}
    </svg>
  );
}

const VISTO_WIDTH = 96;

function useFreshTag(key: string | null): boolean {
  const [stale, setStale] = useState<string | null>(null);
  useEffect(() => {
    if (key === null) return;
    const t = setTimeout(() => setStale(key), 1400);
    return () => clearTimeout(t);
  }, [key]);
  return key !== stale;
}

export function Overlay({
  state,
  scale,
  stage,
}: {
  state: OverlayState;
  scale: number;
  stage: { width: number; height: number };
}) {
  const { focus, tieOut, visto } = state;
  const cursor =
    state.cursor === null
      ? null
      : {
          ...state.cursor,
          x: Math.max(12, Math.min(state.cursor.x, stage.width - 28)),
          y: Math.max(12, Math.min(state.cursor.y, stage.height - 44)),
        };
  const tagKey = cursor ? `${cursor.who}-${Math.round(cursor.x)}-${Math.round(cursor.y)}` : null;
  const freshTag = useFreshTag(tagKey);
  const tagLeft = cursor ? (stage.width - cursor.x) * scale < 110 : false;

  return (
    <div className={styles.overlay} aria-hidden="true">
      {focus !== null && (
        <div
          className={focus.turn ? `${styles.spot} ${styles.spotTurn}` : styles.spot}
          style={{
            left: focus.rect.x - 6,
            top: focus.rect.y - 6,
            width: focus.rect.width + 12,
            height: focus.rect.height + 12,
          }}
        />
      )}
      {tieOut !== null && tieOut.rects.length >= 2 && <TieOut {...tieOut} />}
      {visto !== null && (
        <svg
          className={styles.visto}
          style={{
            left: Math.max(8, visto.x + visto.width - VISTO_WIDTH - 4),
            top: Math.max(8, visto.y + visto.height / 2 - 14),
            width: VISTO_WIDTH,
            height: 28,
          }}
          viewBox="0 0 96 28"
        >
          <path pathLength={1} d="M6 16 L 16 24 L 36 4 M 30 18 C 44 8, 52 26, 62 15 S 78 9, 90 14" />
        </svg>
      )}
      {cursor !== null && (
        <div
          className={`${styles.cursor} ${cursor.who === "agent" ? styles.cursorAgent : styles.cursorPerson}${cursor.pressing ? ` ${styles.cursorPressing}` : ""}${tagLeft ? ` ${styles.tagLeft}` : ""}${freshTag ? "" : ` ${styles.tagQuiet}`}`}
          style={{ transform: `translate(${cursor.x}px, ${cursor.y}px)` }}
        >
          <div style={{ transform: `scale(${1 / Math.max(0.45, scale)})`, transformOrigin: "0 0" }}>
            {cursor.who === "agent" ? (
              <svg width="22" height="22" viewBox="0 0 24 24">
                <path d="M4 2.5v17l4.6-4.1 3 6.6 2.9-1.3-3-6.5 6.2-.4z" />
              </svg>
            ) : (
              <svg width="26" height="26" viewBox="0 0 24 24">
                <path d="M9 11.5V5a1.6 1.6 0 0 1 3.2 0v5.2l5.1 1c1.3.3 2.1 1.5 1.9 2.8l-.8 5a3 3 0 0 1-3 2.5h-4.2a3 3 0 0 1-2.4-1.2L4.9 15.7a1.5 1.5 0 0 1 2.3-1.9z" />
              </svg>
            )}
            <span>{cursor.who === "agent" ? "Somi" : "Você"}</span>
          </div>
        </div>
      )}
    </div>
  );
}
