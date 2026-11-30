// The Avenza dot mark: eight dots on a leaning three by three grid, the bottom-centre place free.
//
// Source of truth: brand-lab/react/ (shipped in the brand pack as avenza-brand/avenza/react/). The same file is copied into
// avenza-bot (src/components/lime/avenza/brand/) and avenza-harness (apps/web/src/brand/). Change it in brand-lab
// first, then copy it to both; never edit one copy alone.
//
// Each state has a resting pose that reads in one colour and without movement:
//
//   still     eight solid dots
//   thinking  dots slide through the free place, one at a time
//   working   dots light in reading order
//   needs     a hollow ninth dot waits in the free place (it needs you)
//   done      one swell, then still
//   error     the crossbar dot drops into the foot, shrinks and takes the second colour
//
// With reduced motion every state holds its resting pose: no sliding, no swell, no pulse and no opacity loop.
//
// Changing state always returns the dots to the A first. `done` and `error` given as the first state draw at rest; the
// swell and the drop play only when the state changes.
//
// The file has two halves. The model (`restPose`, `createMark`) is pure and needs no DOM. `mountMark` draws a model into
// an <svg> and runs one shared frame loop, which sleeps when every mark is at rest.

export type MarkState = 'still' | 'thinking' | 'working' | 'needs' | 'done' | 'error';

/** How far each row up shifts right, in pitches: a lean of 13.5 degrees. */
export const LEAN = 0.24;
/** Dot diameter, in pitches. */
export const DOT = 0.83;
/** The mark's box, in pitches: the SVG viewBox is `0 0 MARK_W MARK_H`. */
export const MARK_W = 2 + DOT + 2 * LEAN;
export const MARK_H = 2 + DOT;

/** The logo's tempo, in milliseconds. These are part of the drawing, like keyframes; nothing outside this file sets them. */
export const TIMING = {
  slide: 250,
  slidePause: 70,
  homeStep: 130,
  workingStep: 105,
  needsPulse: 1300,
  dropIn: 520,
  dropOut: 240,
  smooth: 45,
} as const;

/** The fallen error dot's size, as a share of a dot. */
export const FALLEN_SCALE = 0.55;

/** Outline weight of the hollow dot, in pitches. Heavier when the mark is 24 px tall or less, so it survives. */
export const outlineWeight = (small: boolean): number => (small ? 0.17 : 0.1);

export interface DotPose {
  x: number;
  y: number;
  scale: number;
  opacity: number;
  /** True for the dot that has dropped in an error: it is drawn in the second colour. */
  fallen: boolean;
}

export interface GhostPose {
  x: number;
  y: number;
  scale: number;
  opacity: number;
}

export interface Pose {
  /** Eight dots. Index is identity, not position: a dot keeps its index while it slides. */
  dots: DotPose[];
  /** The hollow ninth dot. */
  ghost: GhostPose;
}

type Cell = readonly [number, number];

// [column, row], row 0 at the top, in reading order.
const HOME: readonly Cell[] = [[0, 0], [1, 0], [2, 0], [0, 1], [1, 1], [2, 1], [0, 2], [2, 2]];
const FREE: Cell = [1, 2];
const BAR: Cell = [1, 1];
const TAU = Math.PI * 2;

const same = (a: Cell, b: Cell): boolean => a[0] === b[0] && a[1] === b[1];
const rank = (c: Cell): number => HOME.findIndex((h) => same(h, c));

/** Centre of a cell, in pitches. */
export const cellXY = (c: Cell): [number, number] => [DOT / 2 + c[0] + (2 - c[1]) * LEAN, DOT / 2 + c[1]];

function around(c: Cell): Cell[] {
  const out: Cell[] = [];
  if (c[1] > 0) out.push([c[0], c[1] - 1]);
  if (c[0] < 2) out.push([c[0] + 1, c[1]]);
  if (c[1] < 2) out.push([c[0], c[1] + 1]);
  if (c[0] > 0) out.push([c[0] - 1, c[1]]);
  return out;
}

const clamp = (v: number, a: number, b: number): number => (v < a ? a : v > b ? b : v);
const ease = (p: number): number => (p < 0.5 ? 4 * p * p * p : 1 - Math.pow(-2 * p + 2, 3) / 2);
const approach = (v: number, target: number, step: number): number => (v < target ? Math.min(target, v + step) : Math.max(target, v - step));
// One swell, over within a second.
const swell = (seconds: number): number => (seconds > 0 && seconds < 1 ? 0.16 * Math.exp(-9 * seconds) * Math.sin(20 * seconds) : 0);
const workingOpacity = (behind: number): number => 0.26 + 0.74 * Math.exp(-behind * 0.85);

function bounce(p: number): number {
  const n = 7.5625;
  const d = 2.75;
  if (p < 1 / d) return n * p * p;
  if (p < 2 / d) { const q = p - 1.5 / d; return n * q * q + 0.75; }
  if (p < 2.5 / d) { const q = p - 2.25 / d; return n * q * q + 0.9375; }
  const q = p - 2.625 / d;
  return n * q * q + 0.984375;
}

/** The pose a state rests on: what a still image of it shows. */
export function restPose(state: MarkState): Pose {
  const free = cellXY(FREE);
  const dots = HOME.map((cell, i): DotPose => {
    const [x, y] = cellXY(cell);
    if (state === 'error' && same(cell, BAR)) return {x: free[0], y: free[1], scale: FALLEN_SCALE, opacity: 1, fallen: true};
    return {x, y, scale: 1, opacity: state === 'working' ? workingOpacity(i) : 1, fallen: false};
  });
  return {dots, ghost: {x: free[0], y: free[1], scale: 1, opacity: state === 'needs' ? 1 : 0}};
}

export interface MarkModel {
  readonly state: MarkState;
  set(state: MarkState): void;
  /** Advance to `now` (ms) after `dt` ms and return what to draw. `reduced` holds positions and sizes still. */
  tick(now: number, dt: number, reduced: boolean): Pose;
  /** True when nothing will change until the next `set`, so the frame loop may sleep. */
  resting(reduced: boolean): boolean;
  /** False while dots are still travelling to their pose; a mark off screen must keep ticking until this is true. */
  readonly settled: boolean;
}

interface Slide { dot: number; from: Cell; to: Cell; t0: number; dur: number; pause: number }

/** A mark's state over time, with no DOM. `seed` fixes the order thinking slides its dots in. */
export function createMark(options: {state?: MarkState; seed?: number} = {}): MarkModel {
  let state: MarkState = options.state ?? 'still';
  let seed = Math.max(1, Math.floor(options.seed ?? 1)) % 2147483647;

  const cells: Cell[] = HOME.map((c) => [c[0], c[1]]);
  let hole: Cell = FREE;
  let cameFrom: Cell | null = null;
  let slide: Slide | null = null;
  let nextAt = 0;

  // A first state is already at rest: no drop, no swell.
  let dropK = state === 'error' ? 1 : 0;
  let settled = true;
  let settledAt = state === 'done' ? -1e7 : 0;
  let calm = true;
  let lastNow = 0;
  const scale = restPose(state).dots.map((dot) => dot.scale);
  const opacity = HOME.map(() => 1);
  let ghostOpacity = state === 'needs' ? 1 : 0;

  const random = (): number => {
    seed = (seed * 48271) % 2147483647;
    return seed / 2147483647;
  };
  const dotAt = (c: Cell): number => cells.findIndex((cell) => same(cell, c));

  const start = (from: Cell, now: number, dur: number, pause: number): void => {
    slide = {dot: dotAt(from), from, to: hole, t0: now, dur, pause};
  };

  // First step of the shortest way home for the free place, through cells that hold dots.
  const homeStep = (): Cell | null => {
    const key = (c: Cell): string => `${c[0]},${c[1]}`;
    const prev = new Map<string, Cell | null>([[key(hole), null]]);
    const queue: Cell[] = [hole];
    while (queue.length > 0) {
      const c = queue.shift() as Cell;
      if (same(c, FREE)) break;
      for (const d of around(c)) {
        if (prev.has(key(d)) || dotAt(d) < 0) continue;
        prev.set(key(d), c);
        queue.push(d);
      }
    }
    if (!prev.has(key(FREE))) return null;
    let step: Cell = FREE;
    for (;;) {
      const before = prev.get(key(step));
      if (before == null || same(before, hole)) return step;
      step = before;
    }
  };

  const tick = (now: number, dt: number, reduced: boolean): Pose => {
    lastNow = now;
    // slides
    if (slide !== null && now >= slide.t0 + slide.dur) {
      cells[slide.dot] = slide.to;
      cameFrom = hole;
      hole = slide.from;
      nextAt = now + slide.pause;
      slide = null;
    }
    if (slide === null && now >= nextAt) {
      if (state === 'thinking' && !reduced && dropK === 0) {
        const open = around(hole).filter((c) => dotAt(c) >= 0);
        const fresh = open.filter((c) => cameFrom === null || !same(c, cameFrom));
        const choice = fresh.length > 0 ? fresh : open;
        const pick = choice[Math.floor(random() * choice.length)];
        if (pick !== undefined) start(pick, now, TIMING.slide, TIMING.slidePause);
      } else if ((state !== 'thinking' || reduced) && !same(hole, FREE)) {
        const step = homeStep();
        if (step !== null) start(step, now, reduced ? 0 : TIMING.homeStep, 0);
      }
    }
    const home = slide === null && same(hole, FREE);

    // the drop
    const wantDrop = state === 'error' && home;
    if (reduced) dropK = wantDrop ? 1 : 0;
    else dropK = approach(dropK, wantDrop ? 1 : 0, dt / (wantDrop ? TIMING.dropIn : TIMING.dropOut));

    // Thinking travels while motion is allowed; held still, it is the A like any other resting pose.
    const travelling = state === 'thinking' && !reduced;
    const nowSettled = travelling ? dropK === 0 : state === 'error' ? home && dropK === 1 : home && dropK === 0;
    if (nowSettled && !settled) settledAt = now;
    settled = nowSettled;
    const seconds = settled ? (now - settledAt) / 1000 : 0;
    const k = dt > 0 ? 1 - Math.exp(-dt / TIMING.smooth) : 1;
    const free = cellXY(FREE);

    calm = true;
    const dots = cells.map((cell, i): DotPose => {
      let [x, y] = cellXY(cell);
      let s = 1;
      let o = 1;
      let fallen = false;

      if (slide !== null && slide.dot === i) {
        const p = slide.dur > 0 ? ease(clamp((now - slide.t0) / slide.dur, 0, 1)) : 1;
        const a = cellXY(slide.from);
        const b = cellXY(slide.to);
        x = a[0] + (b[0] - a[0]) * p;
        y = a[1] + (b[1] - a[1]) * p;
      }

      if (settled) {
        if (state === 'working') {
          if (reduced) {
            o = workingOpacity(rank(cell));
          } else {
            const phase = (seconds * 1000) / TIMING.workingStep;
            const behind = (((phase - rank(cell)) % 8) + 8) % 8;
            o = workingOpacity(behind);
            s = 1 + 0.12 * Math.exp(-behind * 2.2);
          }
        } else if (state === 'done' && !reduced) {
          s = 1 + swell(seconds);
        }
      }

      if (dropK > 0 && same(cell, BAR)) {
        const g = bounce(dropK);
        x += (free[0] - x) * g;
        y += (free[1] - y) * g;
        s *= 1 + (FALLEN_SCALE - 1) * clamp(g, 0, 1);
        fallen = dropK > 0.3;
      }

      let shownScale = (scale[i] ?? 1) + (s - (scale[i] ?? 1)) * k;
      let shownOpacity = (opacity[i] ?? 1) + (o - (opacity[i] ?? 1)) * k;
      if (Math.abs(shownScale - s) < 0.002) shownScale = s;
      if (Math.abs(shownOpacity - o) < 0.004) shownOpacity = o;
      if (shownScale !== s || shownOpacity !== o) calm = false;
      scale[i] = shownScale;
      opacity[i] = shownOpacity;
      return {x, y, scale: shownScale, opacity: shownOpacity, fallen};
    });

    // the hollow dot that waits in the free place
    let ghostTarget = 0;
    let ghostScale = 1;
    if (settled && state === 'needs') {
      const wave = reduced ? 1 : 0.5 - 0.5 * Math.cos((TAU * seconds * 1000) / TIMING.needsPulse);
      ghostTarget = 0.2 + 0.8 * wave;
      ghostScale = 0.9 + 0.1 * wave;
    }
    ghostOpacity += (ghostTarget - ghostOpacity) * k;
    if (Math.abs(ghostOpacity - ghostTarget) < 0.004) ghostOpacity = ghostTarget;
    if (ghostOpacity !== ghostTarget) calm = false;

    return {dots, ghost: {x: free[0], y: free[1], scale: ghostScale, opacity: ghostOpacity}};
  };

  return {
    get state() { return state; },
    get settled() { return settled; },
    set(next) {
      if (next === state) return;
      state = next;
      settled = false;
      calm = false;
    },
    tick,
    resting(reduced) {
      if (!settled || !calm) return false;
      // held still: every state is at rest once its pose is reached
      if (reduced || state === 'still' || state === 'error') return true;
      // the swell lasts well under a second
      if (state === 'done') return lastNow - settledAt > 1000;
      return false;
    },
  };
}

// ------------------------------------------------------------------------------------------------------------- drawing

export interface MarkHandle {
  set(state: MarkState): void;
  destroy(): void;
}

interface Drawn {
  svg: SVGSVGElement;
  model: MarkModel;
  dots: SVGElement[];
  ghost: SVGElement | null;
  built: boolean;
  forcedReduced: boolean;
  visible: boolean;
  drawn: boolean;
}

const SVG_NS = 'http://www.w3.org/2000/svg';
const DROP_FILL = 'var(--mark-drop, currentColor)';
const fix = (v: number): string => v.toFixed(3);
/** The `transform` of a dot or of the hollow dot. Shared with the React first paint so both write the same string. */
export const poseTransform = (p: {x: number; y: number; scale: number}): string => `translate(${fix(p.x)} ${fix(p.y)}) scale(${fix(p.scale)})`;

const marks: Drawn[] = [];
let frame = 0;
let last = 0;
let media: MediaQueryList | null = null;
let watcher: IntersectionObserver | null = null;
let wired = false;

function reducedNow(): boolean {
  return (media !== null && media.matches) || document.documentElement.getAttribute('data-motion') === 'reduce';
}

function draw(mark: Drawn, pose: Pose): void {
  pose.dots.forEach((p, i) => {
    const el = mark.dots[i];
    if (el === undefined) return;
    el.setAttribute('transform', poseTransform(p));
    el.setAttribute('opacity', fix(p.opacity));
    el.style.fill = p.fallen ? DROP_FILL : '';
  });
  if (mark.ghost !== null) {
    mark.ghost.setAttribute('transform', poseTransform(pose.ghost));
    mark.ghost.setAttribute('opacity', fix(pose.ghost.opacity));
  }
  mark.drawn = true;
}

function loop(now: number): void {
  const dt = Math.min(50, now - last);
  last = now;
  const reduced = reducedNow();
  let awake = false;
  for (const mark of marks) {
    const still = reduced || mark.forcedReduced;
    if (mark.drawn && mark.model.resting(still)) continue;
    // a mark off screen waits, unless it still has to get back to its pose; coming into view wakes the loop
    if (mark.drawn && !mark.visible && mark.model.settled) continue;
    draw(mark, mark.model.tick(now, dt, still));
    if (!mark.model.resting(still)) awake = true;
  }
  frame = awake ? requestAnimationFrame(loop) : 0;
}

function wake(): void {
  if (frame !== 0 || typeof requestAnimationFrame !== 'function') return;
  last = performance.now();
  frame = requestAnimationFrame(loop);
}

function wire(): void {
  if (wired) return;
  wired = true;
  if (typeof window !== 'undefined' && typeof window.matchMedia === 'function') {
    media = window.matchMedia('(prefers-reduced-motion: reduce)');
    media.addEventListener?.('change', redrawAll);
  }
  if (typeof MutationObserver === 'function') {
    new MutationObserver(redrawAll).observe(document.documentElement, {attributes: true, attributeFilter: ['data-motion']});
  }
  if (typeof IntersectionObserver === 'function') {
    watcher = new IntersectionObserver((entries) => {
      for (const entry of entries) {
        const mark = marks.find((m) => m.svg === entry.target);
        if (mark !== undefined) mark.visible = entry.isIntersecting;
      }
      wake();
    }, {rootMargin: '80px'});
  }
}

function redrawAll(): void {
  for (const mark of marks) mark.drawn = false;
  wake();
}

function build(svg: SVGSVGElement, state: MarkState, small: boolean): void {
  const pose = restPose(state);
  const weight = outlineWeight(small);
  const size = DOT - weight;
  const rect = (edge: number): SVGElement => {
    const el = document.createElementNS(SVG_NS, 'rect');
    el.setAttribute('x', fix(-edge / 2));
    el.setAttribute('y', fix(-edge / 2));
    el.setAttribute('width', fix(edge));
    el.setAttribute('height', fix(edge));
    el.setAttribute('rx', fix(edge / 2));
    return el;
  };
  const ghost = rect(size);
  ghost.setAttribute('data-mark-ghost', '');
  ghost.setAttribute('fill', 'none');
  ghost.setAttribute('stroke', 'currentColor');
  ghost.setAttribute('stroke-width', fix(weight));
  svg.appendChild(ghost);
  for (let i = 0; i < pose.dots.length; i++) {
    const dot = rect(DOT);
    dot.setAttribute('data-mark-dot', '');
    dot.setAttribute('fill', 'currentColor');
    svg.appendChild(dot);
  }
}

/**
 * Draw a mark into `svg` and keep it moving. If the svg already holds the dots (the React first paint), they are
 * adopted; otherwise they are built. `height` is the rendered height in px: it picks the outline weight when the dots
 * are built here. Without a DOM this returns a handle that does nothing.
 */
export function mountMark(svg: SVGSVGElement, options: {state?: MarkState; height?: number} = {}): MarkHandle {
  if (typeof document === 'undefined') return {set() {}, destroy() {}};
  wire();

  const state = options.state ?? 'still';
  const built = svg.querySelector('[data-mark-dot]') === null;
  if (built) {
    if (!svg.hasAttribute('viewBox')) svg.setAttribute('viewBox', `0 0 ${fix(MARK_W)} ${fix(MARK_H)}`);
    build(svg, state, (options.height ?? 32) <= 24);
  }
  const mark: Drawn = {
    svg,
    model: createMark({state, seed: 1 + marks.length * 7919 + Math.floor(Math.random() * 1000)}),
    dots: Array.from(svg.querySelectorAll<SVGElement>('[data-mark-dot]')),
    ghost: svg.querySelector<SVGElement>('[data-mark-ghost]'),
    built,
    forcedReduced: svg.closest('[data-force-reduced-motion]') !== null,
    visible: true,
    drawn: false,
  };
  marks.push(mark);
  watcher?.observe(svg);
  draw(mark, restPose(state));
  mark.drawn = false;
  wake();

  return {
    set(next) {
      mark.model.set(next);
      mark.drawn = false;
      wake();
    },
    destroy() {
      const at = marks.indexOf(mark);
      if (at >= 0) marks.splice(at, 1);
      watcher?.unobserve(svg);
      if (mark.built) {
        for (const el of mark.dots) el.remove();
        mark.ghost?.remove();
      } else {
        // Leave adopted nodes on the resting pose, so a remount (React StrictMode) starts clean.
        draw(mark, restPose(mark.model.state));
      }
    },
  };
}
