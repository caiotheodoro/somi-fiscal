# Somi Fiscal design system

Plain CSS custom properties and class names, plus two small TypeScript helpers. No runtime dependency, no CSS framework, no font or image fetched from a network. Everything is namespaced (`--sf-*` variables, `.sf-*` classes) and nothing styles `html` or `body`, so importing it cannot restyle code that does not opt in.

## Files

| File | What it is |
|---|---|
| `tokens.css` | All design tokens for light and dark. Variables only. |
| `base.css` | Typography, links and focus rings, scoped to `.sf-root`. |
| `components.css` | The `.sf-*` component classes listed below. |
| `bridge.css` | Aliases the `--somi-*` variables other modules already read to the tokens. |
| `index.css` | Imports the four files above in order. |
| `status.ts` | Maps artifact status strings to a badge tone, pt-BR label and glyph. |
| `contrast.ts` | WCAG contrast maths and the list of colour pairs that must pass. |
| `contrast.test.ts` | Vitest checks for contrast, token hygiene and artifact coverage. |
| `index.ts` | Re-exports the TypeScript helpers. |

## Wiring it in

This module does not edit global app files. The integrator adds one import to the root layout and one wrapper class:

```tsx
// src/app/layout.tsx
import "@/modules/design/index.css";

<body className="sf-root">{children}</body>
```

The app's current `src/app/globals.css` is a dark theme with its own unprefixed variables (`--bg`, `--text`, `--accent`, …). The two do not collide, which leaves the integrator three levels of adoption:

1. **Tokens and bridge only.** Import `tokens.css` and `bridge.css`, and set `data-theme="dark"` on `<html>` to match the dark page. Nothing changes visually except that modules reading `--somi-*` get tone colours that pass 4.5:1 on the dark background instead of their light-theme fallbacks.
2. **Per module.** Wrap one module in `<div class="sf-root" data-theme="dark">` (or without the attribute for a light panel) and use the `.sf-*` classes inside it.
3. **Whole app.** Put `sf-root` on `<body>` as shown above and retire the matching rules in `globals.css`.

Dark mode is opt-in so it cannot surprise a module that has hard-coded colours: set `data-theme="dark"` on any ancestor, or `data-theme="auto"` on `<html>` to follow the operating system. With no attribute the page is light.

## Rules

1. Read colours, sizes and spacing from tokens. `base.css` and `components.css` contain no literal colours, and a test keeps it that way.
2. Colour is never the only signal. Every badge carries text and a glyph; hypothetical content also gets a dashed border; chart series need a text legend or direct labels.
3. The `positive` tone means one thing: the value was compared against the Receita Federal calculator. Do not use green for "good news", lower tax, or a model answering correctly.
4. Anything about the future that is not statute is `caution` (estimate, pilot) or `speculative` (hypothetical scenario). Estimated post-2026 rates are never shown in the `positive` or `info` tone.
5. Money uses `.sf-num` (tabular figures, no wrapping) and is right-aligned in tables. Format strings from the artifacts as they are; do not re-round.
6. Interactive targets are at least `--sf-target-min` (44 px) tall. Focus rings come from `base.css`; do not remove outlines.
7. Motion is limited to colour transitions and is switched off under `prefers-reduced-motion`.

## Tones

| Tone | Glyph | Use for | Status strings mapped in `status.ts` |
|---|---|---|---|
| `positive` | ✓ | Arithmetic compared with the Receita calculator | `Método comparado com Receita`, `live_rfb` |
| `info` | § | Statutory facts; recorded evidence shown as a replay | `Alíquota estatutária`, `real_recorded_replay_runs_not_live` |
| `caution` | ≈ | Estimates, pilot results, human review needed | `Alíquota estimada`, `official_baseline_est`, `pilot_dev_val_only_not_test_frozen` |
| `speculative` | ? | Hypothetical scenarios such as cash-timing simulation | UI only: `UI_STATUS.hypothetical` |
| `critical` | ! | Mismatch, parse failure, validation error | UI only: `UI_STATUS.mismatch` |
| `neutral` | · | The project's own model, out-of-scope items, anything unrecognised | `Modelo próprio`, `UI_STATUS.notCovered` |

`statusDisplay(raw)` returns the neutral tone and the raw text for any string it does not know. It never upgrades an unknown label to `positive`.

```tsx
import { statusDisplay } from "@/modules/design";

const s = statusDisplay(row.coverage.cbs_ibs_is_arithmetic);

<span className="sf-badge" data-tone={s.tone}>
  <span className="sf-badge__glyph" aria-hidden="true">{s.glyph}</span>
  {s.label}
</span>
```

## Colour

Light is warm off-white paper with near-black green ink and one deep teal accent. Dark inverts the same roles. The accent is for the primary action, links and the current selection only.

`contrast.ts` lists 84 foreground and background pairs; `contrast.test.ts` checks each in both themes against these floors:

| Pair | Floor |
|---|---|
| `--sf-color-text` on every surface and every tone background | 7:1 |
| Muted text, subtle text, accent and all six tone foregrounds on every surface | 4.5:1 |
| Tone foreground on its own tone background | 4.5:1 |
| Text on the accent button | 4.5:1 |
| `--sf-color-border-strong`, focus ring and chart series on every surface | 3:1 |

`--sf-color-border` and the tone borders are decorative and are not held to 3:1. Use `--sf-color-border-strong` for any edge that is the only thing marking a control.

Chart series: `--sf-viz-legacy` (current taxes), `--sf-viz-cbs`, `--sf-viz-ibs`, `--sf-viz-is`, `--sf-viz-credit`. They clear 3:1 against surfaces but have not been tested for colour-blind separation, so label series directly or vary the pattern as well.

## Typography

| Token | Stack | Use |
|---|---|---|
| `--sf-font-sans` | `system-ui`, Segoe UI, Roboto, Noto Sans, … | Interface and body |
| `--sf-font-serif` | Source Serif 4, Iowan Old Style, Noto Serif, Georgia, … | Statute citations (`.sf-citation`) |
| `--sf-font-mono` | `ui-monospace`, Cascadia Mono, Roboto Mono, DejaVu Sans Mono, … | Hashes, rule ids, formulas |

All stacks resolve to fonts already on the device; open fonts are named first where they exist and nothing is downloaded. Sizes `--sf-text-xs` to `--sf-text-lg` are fixed in rem; `--sf-text-xl` and above scale with the viewport through `clamp()`. Body copy is capped at `--sf-measure` (68ch).

## Spacing and layout

`--sf-space-1` to `--sf-space-8` run 4, 8, 12, 16, 24, 32, 48, 64 px. Three fluid tokens do the responsive work:

| Token | Range | Use |
|---|---|---|
| `--sf-space-gutter` | 16 to 40 px | Page side padding (`.sf-container`) |
| `--sf-space-section` | 32 to 72 px | Vertical gap between page sections (`.sf-section`) |
| `--sf-space-card` | 16 to 24 px | Card padding |

Layout classes reflow without media queries, so they behave the same inside a narrow panel as on a narrow screen:

- `.sf-container`: centred, max `--sf-width-content` (72rem).
- `.sf-stack`: vertical flow; `data-gap="sm"` or `"lg"`.
- `.sf-cluster`: wrapping row; `data-justify="between"`.
- `.sf-grid`: auto-fit columns; set `--sf-grid-min` to change the minimum column width (default 16rem).
- `.sf-split`: main column plus side panel that drops underneath when there is no room.

If a media query is unavoidable, use 40rem, 64rem and 80rem. Custom properties cannot be used inside media queries, so these are a convention rather than tokens.

## Components

| Class | Notes |
|---|---|
| `.sf-card`, `__header`, `__title` | `data-variant="sunken"` or `"flat"`; `data-speculative="true"` for hypothetical panels. |
| `.sf-stat`, `__label`, `__value`, `__note` | One headline figure. Pair with a badge stating where the number comes from. |
| `.sf-button` | `data-variant="primary"` (one per view), `"quiet"`, or none. Works on `<a>` too. |
| `.sf-badge`, `__glyph` | `data-tone` as in the tones table. Glyph is `aria-hidden`. |
| `.sf-callout`, `__title` | Scope notes and warnings; same `data-tone` values. |
| `.sf-table-wrap` + `.sf-table` | Wrapper scrolls sideways; give it `tabindex="0"`, `role="region"` and `aria-label`. `data-current="true"` on a row marks the selected year. Use `<caption>` and `<th scope>`. |
| `.sf-field`, `.sf-label`, `.sf-hint`, `.sf-error`, `.sf-input`, `.sf-range` | Tie hint and error to the input with `aria-describedby`; set `aria-invalid` on error. |
| `.sf-segmented`, `__option` | Year or preset picker. Selected state reads `aria-pressed`, `aria-selected`, `aria-checked` or `aria-current`. Scrolls sideways on small screens. |
| `.sf-steps`, `.sf-step`, `__formula` | Ordered proof steps on an `<ol>`; numbering is automatic. |
| `.sf-citation`, `.sf-hash`, `.sf-num` | Statute reference, hash or id, tabular number. |
| `.sf-meta` | `<dl>` for facts and provenance. |
| `.sf-legend`, `__swatch` | Chart legend; `data-series` is `legacy`, `cbs`, `ibs`, `is` or `credit`. |
| `.sf-eyebrow`, `.sf-lede`, `.sf-muted`, `.sf-small` | Text helpers. |
| `.sf-skip-link`, `.sf-visually-hidden`, `.sf-skeleton`, `.sf-no-print` | Utilities. |

## Wording that goes with the visuals

These follow the release contract's forbidden claims; the design system gives each a fixed visual treatment so modules do not improvise.

- Post-2026 rates from the reference schedule: `caution` badge with the artifact's own label. Never "alíquota definitiva".
- Split-payment or cash-timing output: `speculative` badge and dashed card. No countdown, no date presented as certain.
- Model results: `info` for recorded replays, `caution` for pilot scorecards. Show the artifact's `warning` text in a `.sf-callout`.
- "Método comparado com Receita" always sits next to the scope note saying what the comparison does not cover.

## Bridge variables

`bridge.css` sets these from the tokens, so they follow the active theme. `--somi-tone-own-model` maps to the neutral tone: violet is reserved here for hypothetical scenarios.

| Variable | Token |
|---|---|
| `--somi-accent` | `--sf-color-accent` |
| `--somi-border` | `--sf-color-border-strong` |
| `--somi-muted` | `--sf-color-text-muted` |
| `--somi-surface` | `--sf-color-surface` |
| `--somi-focus` | `--sf-color-focus` |
| `--somi-font-mono` | `--sf-font-mono` |
| `--somi-warn`, `--somi-tone-estimated` | `--sf-tone-caution-fg` |
| `--somi-danger`, `--somi-tone-bad` | `--sf-tone-critical-fg` |
| `--somi-tone-checked` | `--sf-tone-positive-fg` |
| `--somi-tone-statutory` | `--sf-tone-info-fg` |
| `--somi-tone-own-model`, `--somi-tone-unknown` | `--sf-tone-neutral-fg` |

## Checking changes

```bash
node_modules/.bin/vitest run src/modules/design
```

The tests fail if a colour pair drops below its floor, the two dark blocks drift apart, a stylesheet references a token that does not exist, a literal colour appears outside `tokens.css`, a stylesheet loads a remote resource or styles `html`/`body`, or a status string in `public/data` has no entry in `status.ts`.
