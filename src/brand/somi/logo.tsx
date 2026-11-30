// The Somi logo (5-dot leaning "+" mark + Satoshi Medium vector "somi" outlines) paired with Avenza's state Mark.
// Source of truth: avenza-brand/somi/react/. Loading, thinking, working, needs-you and error states stay on Avenza's 8-dot
// DotMark / Mark engine (dot-mark.tsx, engine.ts).
//
// The mark takes the brand colour from the host app's `[data-mark-tone="brand"]` rule; the letters take the text colour
// around the logo, so one component serves light, dark and high-contrast grounds.

import {MarkDots, isSmall, markFrame, type MarkProps, type MarkState} from './dot-mark';

const LOCKUP_BOX = '0 0 378 101.88';
const SOMI_MARK_BOX = '0 0 101.88 101.88';
const DOT_SIZE = 29.88;
const DOT_RADIUS = 14.94;
// Top-left corner of each dot of the 5-dot leaning "+" in lockup/mark units.
const SOMI_DOTS: ReadonlyArray<readonly [number, number]> = [[44.64,0],[0,36],[36,36],[72,36],[27.36,72]];
const LETTERS_TRANSFORM = 'translate(128.27 93.80) scale(1.28)';
const LETTERS: readonly string[] = [
  'M2.82,-14.23L11.76,-14.23Q11.85,-10.51 14.50,-8.34Q17.16,-6.17 21.78,-6.17Q26.78,-6.17 29.49,-8.12Q32.20,-10.08 32.20,-13.38Q32.20,-15.82 30.76,-17.43Q29.32,-19.03 25.46,-19.97L16.87,-22.02Q10.42,-23.58 7.24,-26.90Q4.07,-30.22 4.07,-35.59Q4.07,-40.12 6.43,-43.41Q8.78,-46.69 12.95,-48.47Q17.12,-50.26 22.50,-50.26Q27.86,-50.26 31.83,-48.38Q35.80,-46.50 38.05,-43.10Q40.30,-39.69 40.36,-34.98L31.41,-34.98Q31.30,-38.76 28.88,-40.87Q26.45,-42.98 22.20,-42.98Q17.80,-42.98 15.41,-41.11Q13.02,-39.24 13.02,-35.90Q13.02,-30.96 20.22,-29.20L28.79,-27.15Q35.04,-25.68 38.10,-22.56Q41.15,-19.44 41.15,-14.00Q41.15,-9.37 38.69,-5.92Q36.22,-2.46 31.84,-0.61Q27.46,1.24 21.63,1.24Q13.02,1.24 7.92,-3.00Q2.82,-7.25 2.82,-14.23Z',
  'M44.36,-24.48Q44.36,-32.05 47.65,-37.83Q50.95,-43.61 56.73,-46.91Q62.50,-50.21 69.83,-50.21Q77.21,-50.21 82.94,-46.91Q88.66,-43.61 91.96,-37.83Q95.26,-32.05 95.26,-24.48Q95.26,-16.98 91.96,-11.19Q88.66,-5.40 82.94,-2.10Q77.21,1.20 69.83,1.20Q62.50,1.20 56.73,-2.10Q50.95,-5.40 47.65,-11.19Q44.36,-16.98 44.36,-24.48ZM53.81,-24.53Q53.81,-19.44 55.86,-15.53Q57.92,-11.61 61.51,-9.42Q65.11,-7.22 69.83,-7.22Q74.55,-7.22 78.14,-9.42Q81.74,-11.61 83.77,-15.53Q85.80,-19.44 85.80,-24.53Q85.80,-29.67 83.77,-33.54Q81.74,-37.40 78.14,-39.59Q74.55,-41.79 69.83,-41.79Q65.11,-41.79 61.51,-39.59Q57.92,-37.40 55.86,-33.54Q53.81,-29.67 53.81,-24.53Z',
  'M111.02,-0.00L101.67,-0.00L101.67,-48.88L110.08,-48.88L111.33,-39.89L110.12,-40.68Q111.62,-44.80 115.69,-47.53Q119.76,-50.26 125.56,-50.26Q132.11,-50.26 136.36,-46.76Q140.61,-43.26 141.95,-37.46L140.22,-37.46Q141.26,-43.26 145.77,-46.76Q150.29,-50.26 156.86,-50.26Q165.27,-50.26 170.07,-45.36Q174.87,-40.46 174.87,-31.97L174.87,-0.00L165.63,-0.00L165.63,-29.74Q165.63,-35.51 162.68,-38.65Q159.73,-41.79 154.74,-41.79Q151.25,-41.79 148.61,-40.22Q145.96,-38.66 144.47,-35.77Q142.97,-32.89 142.97,-28.98L142.97,-0.00L133.68,-0.00L133.68,-29.80Q133.68,-35.56 130.75,-38.65Q127.82,-41.74 122.83,-41.74Q119.34,-41.74 116.68,-40.18Q114.01,-38.61 112.52,-35.76Q111.02,-32.90 111.02,-29.04Z',
  'M183.88,-0.00L183.88,-48.88L193.24,-48.88L193.24,-0.00ZM188.52,-60.54Q185.94,-60.54 184.11,-62.37Q182.29,-64.19 182.29,-66.71Q182.29,-69.29 184.11,-71.12Q185.94,-72.95 188.52,-72.95Q191.05,-72.95 192.87,-71.12Q194.70,-69.29 194.70,-66.71Q194.70,-64.19 192.87,-62.37Q191.05,-60.54 188.52,-60.54Z',
];

/** The Somi lockup: 5-dot "+" mark and Satoshi Medium "somi" outlines. Size with `className` (set height; width follows). */
export function Logo({label, className}: {label?: string; className?: string}) {
  return (
    <svg data-slot="logo" viewBox={LOCKUP_BOX} className={className} focusable="false" {...(label === undefined ? {'aria-hidden': true as const} : {role: 'img' as const, 'aria-label': label})}>
      <g data-mark-tone="brand" fill="currentColor">
        {SOMI_DOTS.map(([x, y]) => <rect key={`${x},${y}`} x={x} y={y} width={DOT_SIZE} height={DOT_SIZE} rx={DOT_RADIUS}/>)}
      </g>
      <g fill="currentColor" transform={LETTERS_TRANSFORM}>
        {LETTERS.map((d, index) => <path key={index} d={d}/>)}
      </g>
    </svg>
  );
}

/** The standalone Somi 5-dot leaning "+" mark (exact 1:1 square). */
export function SomiMark({size, tone = 'brand', label, className}: MarkProps) {
  return (
    <svg
      data-slot="somi-mark"
      data-mark-tone={tone}
      viewBox={SOMI_MARK_BOX}
      width={size}
      height={size}
      className={className}
      focusable="false"
      {...(label === undefined ? {'aria-hidden': true as const} : {role: 'img' as const, 'aria-label': label})}
    >
      <g fill="currentColor">
        {SOMI_DOTS.map(([x, y]) => <rect key={`${x},${y}`} x={x} y={y} width={DOT_SIZE} height={DOT_SIZE} rx={DOT_RADIUS}/>)}
      </g>
    </svg>
  );
}

/**
 * The Avenza 8-dot state mark on its own, not moving. Kept unchanged so loading/thinking/working/needs/error states
 * remain Avenza's engine. For a mark that moves, use `DotMark`.
 */
export function Mark({state = 'still', ...frame}: MarkProps & {state?: MarkState}) {
  return (
    <svg data-slot="brand-mark" data-state={state} {...markFrame(frame)}>
      <MarkDots state={state} small={isSmall(frame.size)}/>
    </svg>
  );
}
