/**
 * Pure keyboard-navigation math for composite widgets (tabs, toolbars,
 * proof-DAG step lists). No DOM, no React: unit-tested in node.
 */

export type RovingOrientation = "horizontal" | "vertical" | "both";

export type RovingOptions = {
  orientation?: RovingOrientation;
  /** Wrap from last to first and back. APG tabs wrap; sliders do not. */
  loop?: boolean;
  /** Right-to-left layout swaps ArrowLeft/ArrowRight. pt-BR is LTR. */
  rtl?: boolean;
  /** Indexes that cannot receive focus. */
  isDisabled?: (index: number) => boolean;
};

type Move = "prev" | "next" | "first" | "last";

function moveForKey(key: string, orientation: RovingOrientation, rtl: boolean): Move | null {
  const horizontal = orientation !== "vertical";
  const vertical = orientation !== "horizontal";
  switch (key) {
    case "ArrowRight":
      return horizontal ? (rtl ? "prev" : "next") : null;
    case "ArrowLeft":
      return horizontal ? (rtl ? "next" : "prev") : null;
    case "ArrowDown":
      return vertical ? "next" : null;
    case "ArrowUp":
      return vertical ? "prev" : null;
    case "Home":
      return "first";
    case "End":
      return "last";
    default:
      return null;
  }
}

/**
 * Index that should receive focus after `key`, or `null` when the key is not
 * a navigation key for this orientation (caller must then NOT preventDefault).
 * Returns `current` when there is nowhere to go.
 */
export function nextRovingIndex(
  key: string,
  current: number,
  count: number,
  options: RovingOptions = {},
): number | null {
  const { orientation = "horizontal", loop = true, rtl = false, isDisabled } = options;
  const move = moveForKey(key, orientation, rtl);
  if (move === null) return null;
  if (count <= 0) return current;

  const enabled = (i: number) => !(isDisabled?.(i) ?? false);

  if (move === "first" || move === "last") {
    const step = move === "first" ? 1 : -1;
    for (let i = move === "first" ? 0 : count - 1; i >= 0 && i < count; i += step) {
      if (enabled(i)) return i;
    }
    return current;
  }

  const step = move === "next" ? 1 : -1;
  let i = current;
  for (let n = 0; n < count; n += 1) {
    i += step;
    if (i < 0 || i >= count) {
      if (!loop) return current;
      i = (i + count) % count;
    }
    if (enabled(i)) return i;
  }
  return current;
}

/** Clamp helper for sliders/steppers: never wraps. */
export function clampIndex(index: number, count: number): number {
  if (count <= 0) return 0;
  return Math.min(count - 1, Math.max(0, Math.trunc(index)));
}
