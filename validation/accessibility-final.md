# Accessibility audit — Somi Fiscal

Date: 2026-11-30 (UTC). Lane: accessibility-audit.

This is a programmatic audit of one page in one browser. It is **not** a WCAG
conformance claim or certification. No screen reader was run and no person with
a disability tested the page. Everything below is either measured (with the
command that measured it) or marked unverified.

## Scope

| Item | Value |
|---|---|
| Production | `https://somi-fiscal.vercel.app/`, HTML sha256 `f9d9f56d89b74a70c384172a34d135f2a45129682d4139f01435893fb99d2c99` |
| Local static build | `out/index.html` (built 13:09 UTC, served on `127.0.0.1:4173`), sha256 `8239718082e0826b7c9ef17ce34803428f1c6f6fc93baf77dab75b7e6720d79e` |
| Source lines cited | commit `9de366f` (`git show HEAD:<file>`); the working tree was being edited by other lanes during the audit |
| Browser | Chrome for Testing 156.0.8078.47, headless, driven by `playwright-core` 1.65.1 already in `node_modules` |
| Rule engine | axe-core 4.10.2, downloaded to `/tmp/a11y/axe.min.js` (sha256 `b511cd9d…e75e3`) and injected at run time. Not added to `package.json`. |
| Own probes | `/tmp/a11y/audit.cjs`, `/tmp/a11y/probe2.cjs` (outside the repo, not retained) |
| Regression test | `tests/e2e/accessibility.spec.ts` (10 tests, no new dependency) |

Production and the local build gave identical results on every check below. The
local build predates the rebrand; **every colour finding has to be re-measured
after the warm-paper palette lands** (see "Rebrand risks").

## Result in one paragraph

Structure, naming and keyboard operation are in good shape: axe reports no
violation at 1280 px in the initial state, with every disclosure open, or with
the scenario lab switched on. Two WCAG AA failures were measured: low text
contrast in five places (1.4.3) and one horizontally scrolling table that a
keyboard cannot scroll at 320 px (2.1.1). Seven lesser defects are listed with
fixes. Screen-reader behaviour was inspected only through the accessibility
tree and DOM, not by listening to one.

## Measurements

### axe-core 4.10.2 (tags: wcag2a, wcag2aa, wcag21a, wcag21aa, wcag22aa, best-practice)

| State | Violations | Rules passed | Incomplete (needs a human) |
|---|---|---|---|
| 1280x800, initial | 0 | 54 | `color-contrast` 398 nodes, `aria-prohibited-attr` 1 |
| 1280x800, all `<details>` and collapsed buttons opened | 0 | 53 | `color-contrast` 532, `aria-prohibited-attr` 1 |
| 1280x800, scenario lab switched on | 0 | not recorded | not recorded |
| 320x640 | 1: `scrollable-region-focusable` (serious), `.table-wrap` | 54 | `color-contrast` 394, `aria-prohibited-attr` 1 |

axe could not decide contrast for any text node because the page background is
a stack of gradients. Contrast was therefore measured on rendered pixels (next
section). axe's zero is not evidence about contrast.

### Text contrast on rendered pixels (WCAG 1.4.3)

Method: full-page screenshot with glyphs made transparent, then for each
visible text run the computed text colour is composited over the pixels behind
it (15 sample points per line box, median). Implemented in
`tests/e2e/accessibility.spec.ts`, test "contrast". All disclosures open.
26 text runs fail, in five groups:

| Ratio | Needs | Text | Where (commit `9de366f`) | Fix |
|---|---|---|---|---|
| 2.62:1 | 4.5 | "base" tag beside the baseline year, 11.5 px | `src/modules/time-machine/TimeMachine.module.css:707` `.baselineTag { color: var(--_muted) }`; `--_muted` (line 23) is 68% of a colour that is already the dim table-header colour | Use the full text colour, or a muted token that is ≥ 4.5:1 on the table surface. Do not stack alpha on an already muted colour. |
| 3.24–3.93:1 | 4.5 | `.mini-label` (hero card and the four evidence cards), 12 px/800 | `src/app/globals.css:81`, colour `--dim: #678178` (line 8) on card gradients | Use the secondary text token (`--muted` today; `fg-2 #45463f` or `fg-3 #62635a` after the rebrand). |
| 3.32–4.16:1 | 4.5 | Year buttons "2025"…"2033" in the comparison table, 11 px/700 (15 buttons) | `TimeMachine.module.css:681` `.yearButton { color: inherit }` inherits the dim `th` colour | Give `.yearButton` the primary text colour. It is a control, not a column label. |
| 3.82–3.85:1 | 4.5 | "resultado" label in the model's intermediate steps, 13.6 px | `src/modules/duel/duel.module.css:6` `--duel-dim: color-mix(in srgb, currentColor 66%, transparent)` applied to an already dimmed parent (computed alpha 0.4356 = 0.66²) | Define `--duel-dim` as a fixed token, not relative to `currentColor`, so nesting cannot compound it. |
| 3.73:1 | 4.5 | "Hipotético" badge, 11 px/600 | `src/modules/scenario-lab/ScenarioLab.module.css:6` `--lab-warn: #b45309` on the dark page | The working tree already changes this badge to `color: inherit`; re-measure after build. `#b45309` gives 4.99:1 on paper `#fffff5` and 4.01:1 on `surface-3 #e7e7d5`. |

Not measured: placeholder text, text inside `<option>`, hover and active
states, disabled states.

### Keyboard (2.1.1, 2.1.2, 2.4.1, 2.4.3, 2.4.7, 2.4.11)

| Check | Result |
|---|---|
| Tab walk at 1280x800 | 49 stops, ends after the last control, no trap |
| Visible controls never reached by Tab | 0 |
| Stops with no focus indicator (outline or style change) | 0 |
| Focus-ring colour vs the pixels it is drawn on | all ≥ 3:1 on the current dark theme |
| Focused control fully covered by the sticky top bar or off screen | 0 |
| Positive `tabindex` | 0 |
| Skip link | first Tab stop, "Pular para o conteúdo", slides to x=16 y=8 (228x39) on focus; Enter moves focus to `main#conteudo`; next Tab lands on "abrir simulador" inside `main` |
| Preset and year pickers | native radios in `<fieldset>` + `<legend>`; ArrowRight moved 2027 → 2028 and focus stayed on the checked radio |
| "Ver 2030" table button | Enter sets `aria-pressed="true"`, keeps focus, updates the year radio |
| Proof step buttons | Enter sets `aria-current="step"`; focus stays on the button |
| Duel example buttons | Space toggles `aria-pressed` |
| Scenario switch | `role="switch"`, Space toggles `aria-checked`; four range inputs each have a label, `aria-valuetext` ("21%", "5 dias", …) and `aria-describedby` |
| Scrollable regions reachable | fails at 320 px for one table (finding 2) |

### Structure and names (1.3.1, 2.4.2, 2.4.6, 3.1.1, 4.1.2)

- `<html lang="pt-BR">`; title "Somi Fiscal — CBS/IBS 2025–2033"; viewport meta `width=device-width, initial-scale=1` (zoom not blocked).
- One `main`, one `h1`; 19 headings, no skipped level (h1 → h2 → h3 → h4).
- Two `nav` landmarks, both named ("Navegação principal", "Passos da prova").
- No duplicate ids; every `aria-labelledby` / `aria-describedby` target exists.
- Every link, button, input, select and `<summary>` has an accessible name (simplified name computation in the test; axe's `button-name`, `link-name`, `label`, `select-name` also pass).
- No `<img>` or `<svg>` on the page.
- 10 elements carry their own `lang` (English engine strings are marked `lang="en"`).
- 8 tables: all have `th`; 7 use `scope`; 3 have a `<caption>`.

### Status messages (4.1.3) — DOM only, not heard

- "Copiar prova" writes "Prova copiada." into a `role="status"` element.
- Changing the year rewrites a `<dl aria-live="polite">` holding about 190 characters of totals and deltas.
- Scenario sliders rewrite a `div aria-live="polite"` holding about 690 characters on every step.
- Choosing a proof step or a duel example changes no live region.

### Layout and motion

| Check | Result |
|---|---|
| 320 px wide (1.4.10) | no horizontal page scroll (`scrollWidth` 320) |
| 640x400, i.e. 1280x800 at 200% (1.4.4) | no horizontal page scroll |
| Text-spacing override at 320 px (1.4.12) | page grows to 370 px wide; see finding 5 |
| Text-spacing override: clipped text | none outside visually hidden helpers |
| `prefers-reduced-motion: reduce` | 0 running animations, `scroll-behavior: auto`, 0 transitions over 50 ms |
| Default motion | 0 running or infinite animations; `scroll-behavior: smooth`; 60 elements with short transitions |
| Target size (2.5.8) | all targets ≥ 24x24 or pass the spacing exception; top-nav links are 16 px tall (finding 7) |
| Forced colours (Windows high contrast) | focus outline still computed as `solid 2px`; screenshot taken but not reviewed |

## Findings and fixes

Files below belong to other lanes; nothing outside this report and the test was changed.

1. **Text contrast below AA in five places — WCAG 1.4.3 (AA), fails.** Table above.
2. **Scorecard table cannot be scrolled by keyboard at 320 px — WCAG 2.1.1 (A), fails.** `src/components/core/ProductApp.tsx:98`, `<div className="table-wrap">` with `overflow-x: auto` (`src/app/globals.css:174`) and no focusable content. Fix: `<div className="table-wrap" role="region" aria-label="Scorecard de pilotos" tabIndex={0}>`, plus a `:focus-visible` outline. The comparison table in the time machine already does this (`role="region"`, `tabindex="0"`, label "Tabela comparativa por ano").
3. **`aria-label` on a plain `div` — ARIA 1.2 prohibited attribute, not announced reliably.** `ProductApp.tsx:186`, `<div className="hero-card" aria-label="Resumo do exemplo 2027">`. Fix: add `role="group"`, or drop the attribute and give the card a visible heading.
4. **Scorecard table headers have no `scope`, and five tables have no caption or label — 1.3.1 advisory.** `ProductApp.tsx:100` (`<th>` → `<th scope="col">`). Uncaptioned: the scorecard table and four tables inside duel disclosures ("Detalhamento do motor", two "Cálculo intermediário do modelo", "Enunciado da tarefa"). Fix: `<caption>` (may be visually hidden) or `aria-labelledby` pointing at the `<summary>` / heading.
5. **Text-spacing override overflows at 320 px — 1.4.12 (AA), defect, no content lost.** `.status-pill` has `white-space: nowrap` (`globals.css:56`) and reaches x=370; the proof explorer header overflows by 2 px. Fix: allow the pill to wrap or hide it under about 400 px; add `min-width: 0` / `overflow-wrap: anywhere` to the proof header row.
6. **Decorative glyphs are read aloud.** `ProductApp.tsx:167` (`brand-mark` "S" gives "S Somi Fiscal") and `:147` (`signoff-icon` "✓"). Fix: `aria-hidden="true"` on both. When the five-dot Somi mark replaces the "S", make the SVG `aria-hidden="true"` next to the visible wordmark, or give it `role="img"` and a label if it stands alone.
7. **Smaller items.**
   - Top-nav links are 16 px tall (`.topnav a`, `globals.css`). They pass 2.5.8 only through the spacing exception. Fix: `padding-block: 6px` or `min-height: 28px` (the brand guide's smallest control).
   - Anchor targets have `scroll-margin-top: 0` under a sticky top bar; a jumped-to section heading can sit under the bar. Fix: `scroll-margin-top` equal to the bar height on `section[id]`.
   - `aria-live` on the whole totals `<dl>` and on the whole scenario results block re-reads up to about 690 characters on each slider step. Fix: keep one short `role="status"` sentence (for example "2030: débito bruto R$ …") and remove `aria-live` from the large blocks. Add the same sentence when a proof step or duel example is chosen.
   - Three `<pre tabIndex={0}>` raw-output blocks in `src/modules/duel/DuelReplayPanel.tsx` are focusable without a role or name. Fix: `role="region"` and `aria-label`.
   - English fragments without `lang="en"`: "zero login · static-first", "Time machine fiscal", "human sign-off", "closed-book", "oracle-statute" (3.1.2). The brand voice is pt-BR; translate them or mark them.
   - Column and era hints exist only as `title` attributes on `th` and `span`; keyboard and touch users cannot open them. The era names are duplicated in visually hidden text; the column hints are not.

## Rebrand risks (computed from the brand tokens, not measured on a build)

WCAG contrast ratios of the tokens in the swarm brief against the four warm surfaces:

| Token | page `#fffff5` | surface `#f8f8ea` | surface-2 `#f0f0e0` | surface-3 `#e7e7d5` |
|---|---|---|---|---|
| fg `#18201c` | 16.54 | 15.53 | 14.46 | 13.30 |
| fg-2 `#45463f` | 9.48 | 8.91 | 8.29 | 7.63 |
| fg-3 `#62635a` | 6.05 | 5.68 | 5.29 | 4.86 |
| line-strong `#84857a` | 3.72 | 3.49 | 3.25 | 2.99 |
| line `#e3e3d2` | 1.29 | 1.21 | 1.13 | 1.04 |
| mark red `#ff3333` | 3.62 | 3.40 | 3.16 | 2.91 |
| current accent `#5ee5a7` | 1.58 | 1.48 | 1.38 | 1.27 |
| current blue `#75b8ff` | 2.08 | 1.95 | 1.81 | 1.67 |
| current dim `#678178` | 4.18 | 3.93 | 3.66 | 3.37 |

- `fg`, `fg-2`, `fg-3` pass 4.5:1 for text on all four surfaces. Paper text on the graphite CTA `#1d2521` is 15.59:1.
- **Focus rings will fail if left as they are.** Today's rings are `#5ee5a7` (`globals.css:39`, and the module fallback `--_focus: var(--tm-focus, var(--sf-color-focus, var(--_accent)))` at `TimeMachine.module.css:14`) and `#75b8ff` in the duel. On paper these are 1.58:1 and 2.08:1. Use ink `#18201c` / `#1d2521` or `--sf-color-focus: #1d5fd1` for the ring, and set `--sf-color-focus` once so the modules inherit it.
- `line #e3e3d2` is a hairline, not a control boundary: 1.29:1. Inputs, selects, the switch track and unselected radio cards need `line-strong` (≥ 3:1 only on page, surface and surface-2; 2.99:1 on surface-3) or a fill difference.
- Red `#ff3333` is under 4.5:1 on every surface, so it cannot carry text. That matches the brand rule "red is the mark only".
- The skip link is mint on dark with a white outline (`globals.css:37–38`); a white outline on paper is invisible.
- Any text built with `color-mix(currentColor N%, transparent)` gets lighter on paper as well; measure it rather than assume.

## Regression test

`tests/e2e/accessibility.spec.ts`, sha256 at hand-off recorded in the lane report. Run:

```bash
PLAYWRIGHT_CHROME_PATH="$(command -v google-chrome)" npx playwright test tests/e2e/accessibility.spec.ts
SOMI_BASE_URL=https://somi-fiscal.vercel.app/ PLAYWRIGHT_CHROME_PATH="$(command -v google-chrome)" npx playwright test tests/e2e/accessibility.spec.ts
```

Result on both production and the local build at audit time: **8 passed, 2 failed, about 10 s**. The two failures are findings 1 and 2. They are left failing on purpose; the test has no allow-list and no soft mode.

| Test | Asserts | Now |
|---|---|---|
| document | lang, title, zoom allowed, one `main`, one `h1`, no skipped heading level, named navs, unique ids, no positive tabindex, aria references resolve, images and SVGs named, a live region exists, tables have headers | pass |
| names and grouping | every control named; radios in a named group; widget roles carry state; nothing focusable inside `aria-hidden` | pass |
| skip link | first Tab stop, in viewport, targets `main`, next Tab is inside `main` | pass |
| keyboard walk | every visible control reached, has an indicator, is not covered, ring ≥ 3:1 on its backdrop, walk terminates | pass |
| radio groups | arrow key changes selection, focus follows | pass |
| contrast | every visible text run ≥ 4.5:1 (3:1 large) on rendered pixels | **fail (finding 1)** |
| pointer targets | 24x24 or spacing exception | pass |
| reduced motion | no animation, no smooth scroll, no transition over 200 ms | pass |
| narrow 320 px | no sideways page scroll; scroll areas keyboard reachable | **fail (finding 2)** |
| 200% zoom | same as above at 640x400 | pass |

Limits of the test: it uses a simplified accessible-name computation, samples the median of 15 points per line (a run half over a different background can slip through), checks focus rings only when they are CSS outlines, covers default states only, and its indicator and contrast checks were not run against a deliberately broken page (no negative control). It is in `npm run test:e2e`, not in `npm run validate`.

## Not verified

- Any real screen reader (NVDA, JAWS, VoiceOver, TalkBack, Orca). Announcement order and verbosity are inferred from the DOM.
- Firefox, Safari, mobile browsers, touch, voice control, switch access, screen magnifiers.
- Forced-colours rendering beyond the focus outline.
- Hover, active, disabled and error states; the hidden NF-e upload; the 404 page.
- Criteria that need judgement: 1.3.2 reading order, 1.3.3, 1.4.1 use of colour (the composition bar and coverage badges were not assessed), 1.4.5, 1.4.13, 2.4.4 link purpose, 2.5.x gestures, 3.2.x, 3.3.x, cognitive load of the dense tables.
- The working tree after the rebrand and the scenario-lab, duel and time-machine edits in progress.
- Evidence files live in `/tmp/a11y/out/{prod,local}/` (axe JSON, tab sequences, aria snapshot, screenshots) and are not retained in Git.

## Addendum — integrated rebrand build, 2026-11-30

The audit above measured the pre-rebrand deployment. The integrated warm-paper build was then re-verified locally from the same static export used for production commit `839758507e017f54b711705896685b342f5bb171`:

| Check | Result |
|---|---|
| `tests/e2e/accessibility.spec.ts` | 10/10 passed |
| Keyboard tab walk, names, grouping, skip link, radio operation, target size, reduced motion, 320 px reflow, 200% zoom | passed in that suite |
| Rendered-text contrast probe | passed in that suite |
| Full WCAG certification / screen-reader review | still not claimed |

The production deployment `dpl_JA38CEXwH8M7erh3DKfsjiKBpTY6` serves the same static export. This remains a programmatic smoke/regression audit, not a WCAG conformance claim.
