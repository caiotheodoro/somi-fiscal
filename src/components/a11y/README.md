# `src/components/a11y` — accessibility kit and implementation guide

Target: WCAG 2.2 AA for a Portuguese (pt-BR) single-page product. Nothing in this
folder computes tax, holds rates or dates, or makes a legal claim; it only decides
how values that already exist are labelled, focused, announced and coloured.

No new dependencies. Logic and server-rendered markup are covered by
`__tests__/` (vitest, node environment, `react-dom/server`). **Not covered:** real
screen-reader output, real keyboard traversal in a browser, zoom/reflow. Those
need the manual pass in §7.

## 1. Wiring (3 lines in the app shell — integrator only)

```tsx
// src/app/layout.tsx
import "@/components/a11y/a11y.css";            // after globals.css
import { AnnouncerProvider, SkipLink, MAIN_CONTENT_ID } from "@/components/a11y";

<html lang="pt-BR">
  <body className="a11y-scope a11y-theme-dark">  {/* drop a11y-theme-dark on a light shell */}
    <SkipLink />
    <AnnouncerProvider>{children}</AnnouncerProvider>
  </body>
</html>

// the page: exactly one <main>, and <header>/<footer> are its SIBLINGS
<header>…</header>
<main id={MAIN_CONTENT_ID} tabIndex={-1}>…</main>
<footer>…</footer>
```

`a11y.css` is opt-in: focus and reduced-motion rules only apply inside
`.a11y-scope`; everything else is `.a11y-*` classes. Colours are `--a11y-*`
custom properties with literal defaults for a light surface and a
`.a11y-theme-dark` / `[data-theme="dark"]` block. To follow the design system
instead, remap after import, e.g. `:root { --a11y-surface: var(--sf-color-surface); … }`
and re-run the contrast audit (§5) on the new values.

Every `.tsx` here starts with `/** @jsxRuntime automatic */`. Reason:
`tsconfig.json` uses `"jsx": "preserve"`, so vitest compiles JSX with the classic
runtime and throws `React is not defined`. The pragma makes the files work in
both Next and vitest.

Tests are co-located. The root `vitest.config.ts` only collects
`tests/unit/**/*.test.ts`, so `npm test` does **not** run them. Run them with:

```bash
npx vitest run --config src/components/a11y/vitest.config.ts
```

## 2. What is in the kit

| Export | Use it for | Why not hand-roll |
|---|---|---|
| `SkipLink`, `MAIN_CONTENT_ID` | first tab stop → `<main>` | sticky top bar otherwise costs every keyboard user the nav links on each visit |
| `VisuallyHidden` (`as="caption"`, `"legend"`…) | table captions, extra context | real text honours `lang`, braille and translation; `aria-label` does not |
| `AnnouncerProvider`, `useAnnounce()`, `LiveStatus` | "CSV exportado", "Exibindo 2027", XML rejected | regions exist before the message; repeats re-announce; no-op without provider |
| `RadioGroup` | preset picker, duel example picker, arm picker | native radios: one tab stop, arrows, "2 de 5" for free |
| `YearSlider` | year 2025–2033 | native range + `aria-valuetext` in Portuguese + previous/next buttons (non-drag alternative, SC 2.5.7) |
| `Tabs` | switching module views, if the shell uses tabs | APG keyboard model, disabled tabs skipped, `manual` activation for costly panels |
| `Disclosure` | raw model output, prompt, proof inputs | `aria-expanded`/`aria-controls`, optional heading wrapper, `contentLang` |
| `Money` | every BRL amount from the engine | exact string re-punctuation (no float), `<data value>`; missing ≠ `R$ 0,00` |
| `ForeignText` | engine `formula` strings, raw model text, English caveats | `lang="en"` so the voice switches (SC 3.1.2) |
| `FiscalAbbr`, `FISCAL_GLOSSARY` | CBS, IBS, IS, NF-e, RFB… | names only; unknown terms are never expanded by guesswork |
| `StatusLabel` | verdicts, coverage tones | text + glyph + border; never colour alone (SC 1.4.1) |
| `ScrollRegion` | wide tables, long `<pre>` | overflow containers are keyboard-unreachable unless focusable and named |
| `usePrefersReducedMotion`, `scrollBehaviorFor` | JS-driven motion | server snapshot is "reduce": motion is an enhancement |
| `nextRovingIndex`, `clampIndex` | any custom composite widget | pure, tested; returns `null` for keys it does not own |
| `contrastRatio`, `meetsContrast`, `auditContrast`, `blend`, `bestRingContrast` | gating colour tokens in tests | rounds ratios down; `blend` handles `rgba()` over a surface |
| `formatBrlExact`, `formatIsoDatePt`, `yearValueText`, `plural` | Portuguese strings for AT | — |

## 3. Rules, in the order they bite

### Keyboard
1. Selection controls are native: `<input type="radio">`, `<input type="range">`, `<select>`, `<button>`. A `<div onClick>` or `<tr onClick>` must contain a real button that does the same thing.
2. A toggle that looks selected says so: `aria-pressed` (toggle button), `aria-current="step"` (step list), `checked` (radio). A CSS class `active` alone is invisible to AT.
3. Every `overflow: auto` box with no focusable child gets `tabIndex={0}`, `role="region"` and a name (`ScrollRegion`).
4. Never `outline: none` on a focusable control without an equal or stronger replacement. A 12 %-alpha glow is not a replacement.
5. `disabled` removes a control from the tab order and from AT context. For "edge reached" states prefer `aria-disabled` and keep focus where it is.
6. After an action that replaces content (preset change, example change), focus stays on the control that was used. Do not move focus to the new content; announce it.
7. Targets ≥ 24×24 CSS px (AA, SC 2.5.8); this kit uses 44 px.

### Labels and structure
8. One `<h1>`. Sections are `<section aria-labelledby>` pointing at their `<h2>`. No skipped levels inside a module; modules accept a heading level or start at `h3` under the shell's `h2`.
9. `aria-label` on a plain `<div>` does nothing. Give it a role (`group`, `region`) or use a heading/`<fieldset>`.
10. Every input has a programmatic label (`htmlFor`/wrapping `<label>`). A `<label>` sitting next to an input without `htmlFor` is not associated.
11. Data tables: `<caption>` (may be visually hidden), `<th scope="col">`, row header `<th scope="row">`. Units in the header, not repeated per cell.
12. `title` is not an accessible affordance (no keyboard, no touch). Use it only as a duplicate of visible or `.a11y-sr-only` text.
13. Decorative glyphs and charts whose data is also in a table/legend: `aria-hidden="true"`.

### Announcements
14. Status after a user action → `role="status"` (polite). Blocking error → `role="alert"`. Standing caveats → `role="note"`, never a live region.
15. Do not put `aria-live` on a large container that re-renders on every slider tick; announce one short sentence for the settled value.
16. Empty/missing is announced as missing ("valor não disponível", "não analisável"), never as zero.

### Colour and contrast
17. Text ≥ 4.5:1; large text (≥ 24 px, or ≥ 18.66 px bold) ≥ 3:1; control boundaries, focus rings and meaningful graphics ≥ 3:1 against adjacent colours.
18. Translucent colours must be composited before measuring (`blend`). Measure against the darkest and lightest surface the text can sit on.
19. Meaning never rides on hue alone: verdicts, coverage tones, chart series and era bands need text, shape or pattern as well.
20. Small uppercase labels (≤ 12 px) need the same 4.5:1 as body text.

### Motion
21. No autoplay, no auto-advancing year playback without a visible pause.
22. Any transition/animation is wrapped in or neutralised by `prefers-reduced-motion: reduce`; JS motion checks `usePrefersReducedMotion()`. `scroll-behavior: smooth` is included.

### Portuguese semantics
23. `<html lang="pt-BR">`. Anything not Portuguese gets its own `lang`: engine `formula` strings (English), English caveats/quotes, raw model output when English. Do **not** tag identifiers (`rule_id`, hashes, field names like `vCBS`) with a language; put them in `<code>`.
24. Amounts are written `R$ 30.751,22` (dot thousands, comma decimals, no-break space). No `aria-label` on amounts. Deltas use a real minus sign `−` plus words when the direction matters ("a mais", "a menos").
25. Dates in prose: "15 de junho de 2027"; ISO stays inside `<time dateTime="2027-06-15">`.
26. First use of an acronym per view: `<FiscalAbbr term="CBS" expand />`; later uses without `expand`.
27. Avoid English UI words where Portuguese exists: "replay" → "reprodução", "sign-off" → "validação humana", "split payment" stays (legal term of art in LC 214/2025) but is marked `lang="en"`.
28. Percentages: `35 %` is read correctly as "trinta e cinco por cento" when written `35%` with comma decimals (`12,5%`); never `0.35`.

### Legal-boundary interaction (why a11y cares)
29. Hidden text is still product copy. `aria-label`, `title`, `VisuallyHidden` and live-region strings are subject to the same forbidden-claims list as visible text (no countdown, no interception-as-fact, no settled future rates). The coverage label must be reachable by AT wherever the number is: if a sighted user sees "Alíquota estimada" next to a figure, the same words must be in the accessible name or description of that figure/control (`YearSlider.describeYear`, `aria-describedby`).

## 4. Recipes

```tsx
// Year + preset (data from presets.json; nothing typed by hand)
<RadioGroup legend="Operação" value={presetId} onChange={setPresetId}
  options={presets.map((p) => ({ value: p.id, label: p.label }))} />
<YearSlider label="Ano de referência" years={data.years} value={year} onChange={setYear}
  describeYear={(y) => rowFor(y)?.coverage.post_2026_reference_rates} />
<LiveStatus message={`Exibindo ${year}: ${plural(row.proof_dag.length, "passo", "passos")} de prova.`} />

// Proof step
<p><ForeignText>{step.formula}</ForeignText></p>   {/* English */}
<code>{step.rule_id}</code>                        {/* identifier: no lang */}

// Duel amount that may be missing
<Money value={side.predicted_tax_brl} />           {/* null → "—" + "valor não disponível" */}

// CSV export feedback
const announce = useAnnounce();
announce("Arquivo CSV exportado.");

// Raw model output
<Disclosure summary="Saída bruta registrada do modelo" contentLang="en">
  <ScrollRegion label="Saída bruta do modelo"><pre>{raw}</pre></ScrollRegion>
</Disclosure>
```

## 5. Contrast gate for any token file

```ts
import { auditContrast, blend } from "@/components/a11y";
const failing = auditContrast([
  { name: "th text", foreground: "#678178", background: "#10221f", level: "AA" },
]).filter((f) => !f.pass);            // → [{ ratio: 3.92, required: 4.5, pass: false }]
```

The values this kit ships (`A11Y_LIGHT_PAIRS`, `A11Y_DARK_PAIRS`) and the two-tone
focus ring (`FOCUS_RING_TONES`) are asserted in `__tests__/a11y.logic.test.ts`,
which also checks that each audited colour literally appears in `a11y.css`.

## 6. Known limits of this kit

- `Tabs` gives disabled tabs `aria-disabled` and skips them with arrows; they stay clickable-but-inert rather than `disabled`.
- `YearSlider` `<datalist>` tick labels render in Chromium/Firefox; Safari support is partial. The visible value and buttons do not depend on it.
- The focus halo is a `box-shadow`; an ancestor with `overflow: hidden` can clip it (the outline itself is also clipped in that case).
- `FISCAL_GLOSSARY` uses the short common name for ICMS.
- Contrast math is WCAG 2.x relative luminance, not APCA.

## 7. Manual pass before release (not automatable here)

1. Tab from the address bar: skip link appears first, lands on `<main>`.
2. Whole golden path with keyboard only: preset → year → proof → export → duel example → raw output.
3. NVDA + Firefox or VoiceOver + Safari in Portuguese: amounts, year value text, coverage labels, the English formula voice switch.
4. 320 px wide and 200 % zoom: no two-dimensional scrolling except inside named scroll regions.
5. OS "reduce motion" on: nothing animates. Windows High Contrast: focus ring and selected states visible.
