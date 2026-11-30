# accessibility-polish — lane report

Lane: implementation · Ownership: `src/components/a11y/**` + this file · Written 2026-11-30 ~07:07 UTC.
Other lanes were still writing while I audited; file hashes pin what I actually read.

## 1. What was delivered

`src/components/a11y/` (17 files, 0 new dependencies, nothing computes tax or holds rates/dates):

| File | sha256 (first 12) | Content |
|---|---|---|
| `README.md` | `f9b1d267df6b` | implementation guide: wiring, 29 rules, recipes, manual test pass |
| `a11y.css` | `b79cc7622dc7` | opt-in base layer (`.a11y-scope`), `--a11y-*` tokens light + `.a11y-theme-dark`, two-tone focus ring, reduced motion, forced colours, print |
| `index.ts` | `1b428a18c9c8` | barrel |
| `SkipLink.tsx` | `81bb02c22530` | "Pular para o conteúdo principal", `MAIN_CONTENT_ID` |
| `VisuallyHidden.tsx` | `806c5c490328` | polymorphic sr-only |
| `LiveRegion.tsx` | `b18284eebbfd` | `AnnouncerProvider`, `useAnnounce`, `LiveStatus` |
| `RadioGroup.tsx` | `8cb10427ca13` | native radios in fieldset/legend |
| `YearSlider.tsx` | `c2a32112d82a` | native range, pt-BR `aria-valuetext`, prev/next buttons |
| `Tabs.tsx` | `a80f9839389c` | APG tabs, automatic/manual activation |
| `Disclosure.tsx` | `027ae8ae86a1` | `aria-expanded` show/hide, `contentLang` |
| `Semantics.tsx` | `50fa520409f9` | `Money`, `ForeignText`, `FiscalAbbr`, `StatusLabel`, `ScrollRegion` (server-renderable) |
| `usePrefersReducedMotion.ts` | `c2c54d4734f5` | `useSyncExternalStore`, server snapshot = reduce |
| `roving.ts` | `1b6562462ef7` | pure arrow/Home/End index math |
| `contrast.ts` | `36c9217cb06b` | WCAG 2.x ratio, `blend`, `auditContrast`, kit colour tables |
| `ptBR.ts` | `297a39068954` | exact BRL string formatter, date/plural/value text, fiscal glossary (names only) |
| `vitest.config.ts` | `00e6d3a941cf` | lane-local runner (see risk R1) |
| `__tests__/a11y.logic.test.ts`, `__tests__/a11y.render.test.tsx` | `f63bffafb571`, `0e8075e1f03c` | 35 tests |

## 2. Verified facts

Each is something I ran or read; commands are from the repo root.

- **V1. Kit tests pass: 35/35** (2 files) — `npx vitest run --config src/components/a11y/vitest.config.ts`, vitest 2.1.9, node environment.
- **V2. `npx tsc --noEmit -p .` printed no errors** at 07:07 UTC with the kit in place (whole repo, snapshot in time; other lanes were still writing).
- **V3. `formatBrlExact` equals `Intl.NumberFormat("pt-BR", BRL)` on every `*_brl` value in `public/data/presets.json`** (sha256 `3fafe4eb28c2…`), asserted in the logic test. It never converts to a float; a 16-digit value survives intact (test).
- **V4. The app shell renders a missing model answer as `R$ 0,00`.** `src/components/core/ProductApp.tsx` (sha256 `8d07ba5dd48f…`) line 13–15 `money()` does `brl(String(value ?? "0"))`, used at line 202 for the duel amount. `public/data/duel-replay.json` (sha256 `ac18257dc5fd…`) example `dev_T6_0008`, arm `closed_book`, has `parsed_ok: false`, `predicted_tax_brl: null`, `error_brl: null`, `confidence: null`. So that card shows a R$ 0,00 prediction the model never made, and line 239 `pct(confidence ?? 0)` shows "0,0%" declared confidence that was never declared. It is the only such side among the 12 examples. `src/modules/duel/DuelReplayPanel.tsx` exists as the lane alternative; I did not verify how it renders this case.
- **V5. Engine `formula` strings are English** (`presets.json`, e.g. "The tax is part of its own base: gross = net / (1 - por dentro burden)") inside a `lang="pt-BR"` document (`src/app/layout.tsx`, sha256 `1d7d016f57b7…`). `ProductApp.tsx` line 62 renders them without `lang`; `src/modules/time-machine/ProofPanel.tsx` line 29 does set `lang="en"`.
- **V6. `ProductApp.tsx` structure problems (static read):**
  - line 383–428: `<header>`, sections and `<footer>` are all inside `<main>`; no skip link; `<main>` has no id.
  - line 147–153 and 229–233: year "timeline" and duel selector buttons mark selection only with CSS class `active` (no `aria-pressed`/`aria-current`); no `type="button"`.
  - line 52 and 147: `aria-label` on role-less `<div>`s (ignored by AT).
  - line 143: range input has a label but no `aria-valuetext`; fine for a bare year, but the era chip/coverage is not tied to it.
  - line 345–348: four Scenario Lab `<label>`s have no `htmlFor` and do not wrap their input, so the number input and three sliders are unlabelled.
  - line 287: scorecard table has no `<caption>` and no `scope`.
  - line 64–65, 210: scrollable `<pre>` blocks and `.proof-list` (`max-height: 620px; overflow: auto`) are not focusable.
  - line 86: bar chart `<div>`s carry value as width only; the value text next to it is adequate, the track should be `aria-hidden`.
  - English UI strings without `lang`: "Time machine fiscal" (125), "human sign-off" (369), "zero login · static-first" (389).
- **V7. `src/app/globals.css` (sha256 `54180ce7e9de…`):**
  - line 97: `outline: none` on `select`/`input`; replacement (line 99) is a 55 %-alpha border plus a 12 %-alpha glow.
  - no `:focus-visible` rule anywhere in the file; buttons and links rely on browser defaults over a dark gradient.
  - line 178 hides `.topnav` at ≤ 980 px with no replacement navigation.
  - line 194 has a global `prefers-reduced-motion` block (good); line 21 `scroll-behavior: smooth` is covered by it.
- **V8. Reduced-motion coverage by stylesheet** (grep counts of `prefers-reduced-motion` vs `transition|animation`): `scenario-lab` 1/3, `proof-dag` 1/1, `time-machine` 1/7, `design/tokens.css` 1 (zeroes duration tokens), `design/components.css` 0/1 (uses the duration tokens), `duel` 0/0, `evidence` 0/0. No stylesheet outside this kit and `design/` has a `forced-colors` block.
- **V9. Lane modules already follow most rules.** Read, not run: `time-machine/YearScrubber.tsx` and `PresetPicker.tsx` use native radios in labels; `ComparisonTable.tsx` has caption, `scope`, a focusable named scroll region and an `aria-pressed` row button; `proof-dag/ProofDagExplorer.tsx` uses `aria-current="step"`, captions and a polite copy status; `scenario-lab/ScenarioLab.tsx` uses `role="switch"`, labelled sliders with `aria-valuetext`, and `lang="en"` on the English disclaimer; `evidence/*` uses `role="note"` for caveats and `lang="en"` on quotes.
- **V10. JSX under vitest needs help.** With `tsconfig.json` `"jsx": "preserve"`, a `.tsx` test fails with `ReferenceError: React is not defined` (observed). `/** @jsxRuntime automatic */` at the top of each `.tsx` fixes it (observed).

## 3. Measurements

WCAG 2.x contrast, computed with `src/components/a11y/contrast.ts`, ratios rounded **down** to 2 decimals. Translucent colours composited first.

Kit colours (asserted in tests): all 15 pairs pass their level. Two-tone focus ring (`#1e3a8a` outline + `#ffffff` halo): worst best-tone contrast over a 18³ RGB grid ≥ 3:1 (asserted); 3.23:1 worst case over the 256 greys (one-off probe).

`src/app/globals.css` tokens (one-off probe, not a committed test):

| Pair | Ratio | Needs | Result |
|---|---|---|---|
| `--text` #edf7f2 on `--bg` #07100f | 17.60 | 4.5 | pass |
| `--muted` #9fb8af on `--bg` | 9.12 | 4.5 | pass |
| `--muted` on `--panel-strong` #10221f | 7.83 | 4.5 | pass |
| `--dim` #678178 on `--bg` | 4.57 | 4.5 | pass (margin 0.07) |
| **`--dim` on `--panel-strong`** | **3.92** | 4.5 | **fail** — used for `th` (11 px), `.mini-label` (12 px), `.hash` (11 px) inside cards |
| `--accent` / `--amber` / `--danger` / `--blue` on `--bg` | 12.14 / 12.52 / 7.24 / 9.22 | 4.5 | pass |
| `.button-primary` #04110c on `--accent` | 12.14 | 4.5 | pass |
| **`--line` (15 % #c9ebdc) on `--bg` / `--panel-strong`** | **1.42 / 1.49** | 3 | **fail** as the only boundary of inputs, selects, secondary buttons |
| input focus border (55 % accent) on `--bg` | 4.30 | 3 | pass, but 1 px and colour-only change |
| **input focus glow (12 % accent) on `--bg`** | **1.26** | 3 | **fail** as a focus indicator |

Card backgrounds are gradients/`rgba()`; I measured against the solid `--panel-strong`, so real values differ slightly — treat ±0.3 as noise, the two failures above are not near the line.

## 4. Conjectures (not verified)

- C1. `aria-live="polite"` on the whole stats `<dl>` (`time-machine/TimeMachine.tsx:169`) and on the results block (`scenario-lab/ScenarioLab.tsx:269`) will be verbose while dragging a slider. Plausible from the markup; needs a screen reader to confirm.
- C2. Browser default focus rings on the dark gradient are probably adequate in Chromium (two-tone) and weak in Safari/Firefox. Not tested in any browser.
- C3. `<datalist>` tick labels under `YearSlider` will not render in Safari. From memory of platform support, not checked.
- C4. Screen readers read `R$ 30.751,22` correctly in a pt-BR document without `aria-label`. Standard behaviour, not tested here.
- C5. The pragma `@jsxRuntime automatic` is honoured by Next's SWC compiler. `tsc` accepts it; I did not run `next build`.

## 5. Dead ends

- Co-located tests are not collected by `npm test`: root `vitest.config.ts` (sha256 `dbd678c26234…`, appeared mid-run) includes only `tests/unit/**/*.test.ts`, which I do not own. Worked around with a lane-local config.
- No jsdom/happy-dom/testing-library in `node_modules`, so focus movement, key handling in `Tabs`, live-region timing and `usePrefersReducedMotion` subscription are **untested**; only their pure parts (`nextRovingIndex`) and static markup are.
- Could not chain `--a11y-*` to the design tokens by default: two shells currently compete (`src/app/globals.css` dark, unprefixed vars; `src/modules/design/tokens.css` sha256 `7efff2083a7f…` light-default `--sf-*`). The kit ships its own audited light/dark values and a documented remap instead.
- No browser run, no axe, no screen reader: Playwright specs belong to other lanes and no server was started (per lane rules).

## 6. Integration risks

- **R1. Kit tests are outside `npm run validate`.** Either add `"src/**/__tests__/**/*.test.{ts,tsx}"` to the root vitest `include`, or run `npx vitest run --config src/components/a11y/vitest.config.ts` as a separate gate.
- **R2. Duplication with `src/modules/design`** (`.sf-visually-hidden`, `.sf-skip-link`, focus rule on `.sf-root`, its own `contrast.ts`). Both are opt-in by class so they do not collide, but the integrator should pick one focus rule: `.a11y-scope` and `.sf-root` on the same element would stack an outline and a halo (harmless, slightly heavy).
- **R3. `a11y.css` is not imported anywhere.** Nothing changes until the shell imports it and adds `class="a11y-scope a11y-theme-dark"` to `<body>` (README §1).
- **R4. `.a11y-radio-option:has(...)`** needs `:has()` (Chromium 105+, Safari 15.4+, Firefox 121+). Without it the native radio dot still shows selection; only the card border emphasis is lost.
- **R5. `/** @jsxRuntime automatic */` sits above `"use client"`.** Directives may follow comments, so this is valid; flagged because it is unusual (see C5).
- **R6. Side effect outside my ownership:** my first `npx tsc --noEmit` created `tsconfig.tsbuildinfo` at the repo root (`"incremental": true`). It is untracked and not in `.gitignore`. I did not delete it (lane rule). Add it to `.gitignore` or remove it.
- **R7. Hidden strings are product copy.** `aria-label`/`title`/sr-only text is not scanned by a visual review; the compliance scan should include them. The kit's own strings contain no rates, dates or legal effects (glossary test asserts no digits or `%`).

## 7. Recommended fixes for the integrator, by value

1. **V4** — stop rendering null as zero: use `<Money value={…} />` (or the duel lane's panel) and show "não declarada" for null confidence. This is a truthfulness bug, not only an accessibility one.
2. Import the kit (R3), add `<SkipLink />`, move `<header>`/`<footer>` out of `<main>`, give `<main>` `id={MAIN_CONTENT_ID} tabIndex={-1}`.
3. `globals.css`: delete `outline: none` (line 97); raise `--dim` to at least `--muted` inside cards; give controls a ≥ 3:1 border.
4. `ProductApp.tsx`: `aria-pressed` + `type="button"` on timeline and duel selector buttons (or swap for `RadioGroup`/`YearSlider`); `htmlFor` on the four Scenario Lab labels; `<caption>` + `scope="col"` on the scorecard table; `lang="en"` on formulas; `ScrollRegion` around `.proof-list` and raw `<pre>`.
5. Prefer the lane modules over the inline versions in `ProductApp.tsx` where they exist — they already satisfy most of §3 of the kit README (V9).
6. Run the manual pass in `src/components/a11y/README.md` §7 before recording the video.

## 8. Commands run

`npx vitest run src/components/a11y` (×4, before the root config existed), `npx vitest run --config src/components/a11y/vitest.config.ts` (×2), `npx tsc --noEmit -p .` (several times), `sha256sum`, `grep`/`sed`/`cat`/`python3` read-only inspection. No installs, no git writes, no servers, no process kills. One temporary probe test was created inside my own folder and moved to `/tmp`.
