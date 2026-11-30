// The Avenza mark as a React component. Source of truth: brand-lab/react/ (in the brand pack as avenza-brand/avenza/react/);
// copied unchanged into avenza-bot and avenza-harness. See engine.ts for the states.
//
// Colour comes from CSS only. The host app sets `color` (and `--mark-drop`, the fallen error dot's colour) for
// `[data-mark-tone="brand"]`; tone `ink` takes the text colour around it.

import {memo, useLayoutEffect, useRef} from 'react';
import {DOT, MARK_H, MARK_W, mountMark, outlineWeight, poseTransform, restPose, type MarkHandle, type MarkState} from './engine';

export type MarkTone = 'brand' | 'ink';

export interface MarkProps {
  /** Rendered height in px. Leave it out to size the mark with `className`. */
  size?: number;
  /** `brand` is the logo red, for Avenza itself. `ink` follows the surrounding text colour. */
  tone?: MarkTone;
  /** Accessible name. Without one the mark is decorative and hidden from assistive technology. */
  label?: string;
  className?: string;
}

const VIEW_BOX = `0 0 ${MARK_W.toFixed(3)} ${MARK_H.toFixed(3)}`;
const DROP_FILL = {fill: 'var(--mark-drop, currentColor)'} as const;
const isSmall = (size: number | undefined): boolean => size !== undefined && size <= 24;

/** The attributes every mark <svg> shares: box, size, tone and how it is named. */
export function markFrame({size, tone = 'brand', label, className}: MarkProps) {
  return {
    viewBox: VIEW_BOX,
    ...(size === undefined ? {} : {height: size, width: Number(((size * MARK_W) / MARK_H).toFixed(2))}),
    'data-mark-tone': tone,
    className,
    focusable: 'false' as const,
    ...(label === undefined ? {'aria-hidden': true as const} : {role: 'img' as const, 'aria-label': label}),
  };
}

/** The dots of a state's resting pose. When the mark is live, the engine adopts these nodes. */
export function MarkDots({state, small}: {state: MarkState; small: boolean}) {
  const pose = restPose(state);
  const weight = outlineWeight(small);
  const edge = DOT - weight;
  return (
    <>
      <rect data-mark-ghost="" x={-edge / 2} y={-edge / 2} width={edge} height={edge} rx={edge / 2} fill="none" stroke="currentColor" strokeWidth={weight} opacity={pose.ghost.opacity} transform={poseTransform(pose.ghost)}/>
      {pose.dots.map((dot, index) => (
        <rect key={index} data-mark-dot="" x={-DOT / 2} y={-DOT / 2} width={DOT} height={DOT} rx={DOT / 2} fill="currentColor" opacity={dot.opacity} transform={poseTransform(dot)} style={dot.fallen ? DROP_FILL : undefined}/>
      ))}
    </>
  );
}

// React draws the first pose once; after that the nodes belong to the engine, so they never re-render.
const FirstPaint = memo(MarkDots, () => true);

/**
 * The live mark: it moves with `state`. Use it for the agent (thinking, working, needs, done, error). For a mark that
 * never moves, `Mark` in logo.tsx is cheaper.
 */
export function DotMark({state, size = 20, tone, label, className}: MarkProps & {state: MarkState}) {
  const svg = useRef<SVGSVGElement>(null);
  const handle = useRef<MarkHandle | null>(null);
  const small = isSmall(size);

  // Mount once per outline weight: the dots are rebuilt when the size crosses 24 px.
  useLayoutEffect(() => {
    if (svg.current === null) return undefined;
    const mounted = mountMark(svg.current, {state, height: size});
    handle.current = mounted;
    return () => {
      mounted.destroy();
      handle.current = null;
    };
    // `state` and `size` are read at mount only; the effect below follows `state`.
  }, [small]);

  useLayoutEffect(() => {
    handle.current?.set(state);
  }, [state]);

  return (
    <svg ref={svg} data-slot="dot-mark" data-state={state} {...markFrame({size, tone, label, className})}>
      <FirstPaint key={small ? 'small' : 'regular'} state={state} small={small}/>
    </svg>
  );
}

export {isSmall};
export type {MarkState};
