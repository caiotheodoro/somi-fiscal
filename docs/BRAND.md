# Somi Fiscal brand rules

How the Avenza and Somi brand applies to this app. Written 2026-11-30 and reconciled with the canonical owner repository `avenza-brand` at commit `3f95714f95e39aa75db6c9c158767727cf2591dc`; earlier `swarm/brand/` references are historical paths, not committed. This file gives rules; it changes no product code.

Each rule is marked:

- **[guide]** stated in the brand guide. Path and line are given.
- **[derived]** this document's application of the guide to an evidence-first tax tool. The guide does not say it; the owner can overrule it.
- **[open]** the guide is silent or contradicts itself. Nothing is invented to fill the gap.

Paths starting `guide/`, `assets/` and `somi-lp/` are under `swarm/brand/`.

## 1. Identity

| Rule | Source |
|---|---|
| The product mark is five dots forming a + on Avenza's leaning 3×3 grid (13.5°, lean 0.24 per row, dot diameter 0.83 pitch), in a 1:1 box `0 0 101.88 101.88`. | [guide] `guide/somi/README.md:7`, `assets/somi/tokens/tokens.json` |
| Use the vector files. Never set "somi" or "avenza" in a text font as a logo. | [guide] `guide/avenza/README.md:38`, `guide/lp-system/06-…md:72` |
| Red `#ff3333` is the mark and nothing else in product UI: no buttons, links, warnings, focus rings, chart series or badges. | [guide] `guide/somi/README.md:29`, `guide/lp-system/01-…md:19` |
| Only the logo, lockups, app icons and default favicon are Somi's. Loading, thinking, working, needs-you and error states stay on Avenza's eight-dot engine. | [guide] `guide/somi/README.md:9` |
| A state never recolours the mark. An error is drawn in ink, not red. | [guide] `guide/avenza/README.md:34` |
| There is no second graphic device: no illustrations, icon tiles, blobs or decorative gradients. | [guide] `guide/avenza/README.md:7` |
| Header carries the small Somi logo only. The parent signature goes in the footer. | [guide] `guide/lp-system/09-…md:45` |
| Footer signature "por avenza": Somi logo 22 px, hairline 1×14 px, `por` 11 px/500 muted, Avenza letters only at 8 px tall, no Avenza dot mark. | [guide] `guide/lp-system/08-…md:111` |
| There is no tagline. The pack's descriptor is "Agentes para contabilidade". | [guide] `guide/avenza/README.md:90` |

**"Somi Fiscal" has no official lockup.** [open] The pack contains nine logo SVGs, all for "somi" alone. [derived] Show the official Somi lockup, then a hairline, then `Fiscal` as ordinary UI text (weight 500, `--fg`), following the "por avenza" pattern. Do not draw a combined wordmark. The current header (`src/components/core/ProductApp.tsx:167`, a gradient tile with the letter "S") must go.

**Descriptor.** [derived] "Agentes para contabilidade" does not describe this app: it replays recorded model outputs and runs a deterministic engine, with no live agent. Do not use it here. Use a factual line such as "Simulador da transição CBS/IBS, 2025–2033".

**Agent states.** [derived] The app has no live model activity, so `thinking` and `working` are not used. `voice` may be used only for the deterministic guided tour: the words are a fixed artifact-derived script, the state is ink, and it must not imply live inference. Static `SomiMark` and `Logo` from canonical `somi/react/logo.tsx` are copied into `src/brand/somi/`. If a system loading state is needed, the guide separates loading (the system waiting) from thinking (an agent reasoning) at `guide/avenza/README.md:55`.

### Asset files to use

| Use | File | sha256 (first 16) |
|---|---|---|
| Header lockup, light ground | `assets/somi/logo/somi-lockup.svg` | `f6f915c7d2867369` |
| Lockup on dark ground | `assets/somi/logo/somi-lockup-inverse.svg` | `f4853f8c6b156cfb` |
| One-colour lockup (inline SVG only) | `assets/somi/logo/somi-lockup-mono.svg` | `916a0b7d63faff08` |
| Mark | `assets/somi/logo/somi-mark.svg` | `8fd887e46e4a6903` |
| Favicon (byte-identical to the mark) | `assets/somi/icons/favicon.svg` | `8fd887e46e4a6903` |
| PNG favicons | `assets/somi/icons/favicon-32x32.png`, `favicon-16x16.png` | `bb60df8c49e3fdf2`, `c1bc9568d60e2d37` |
| Home screen | `assets/somi/icons/apple-touch-icon.png` | `29446c8468028c8c` |
| App icons | `assets/somi/icons/icon-192.png`, `icon-512.png` | `3bca2ffac0188813`, `a79eccb2f1bb6b38` |
| React components | `assets/somi/react/logo.tsx` | `facae5058b39646f` |

`-mono` files take the surrounding text colour only when inlined; as `<img>` they draw black (`guide/avenza/README.md:63`). Do not ship `favicon-needs-you*` or `favicon-error*`: this app has neither state.

## 2. Colour

### Tokens [guide] `guide/lp-system/01-design-system-and-tokens.md:41-60`

| Token | Value | Role |
|---|---|---|
| `--page` | `#fffff5` | App canvas. Never pure white. |
| `--surface` | `#f8f8ea` | Panels, tables |
| `--surface-2` | `#f0f0e0` | Inset fills, idle controls |
| `--surface-3` | `#e7e7d5` | Selected or active fill |
| `--fg` | `#18201c` | Primary text |
| `--fg-2` | `#45463f` | Secondary text, labels |
| `--fg-3` | `#62635a` | Tertiary text, table headers, placeholders |
| `--line` | `#e3e3d2` | Hairlines inside panels, table rows |
| `--line-strong` | `#84857a` | Table header rule, secondary button outline |
| `--ink` | `#1d2521` | Fill of the one primary action |
| `--ok-tint` / `--ok-text` | `#e3f6e6` / `#246e3a` | Approved badge |
| `--warn-tint` / `--warn-text` | `#fdf1d9` / `#875814` | Sensitive or pending badge and border |
| `--shadow-card` | `0 1px 2px rgb(24 32 28 / .06), 0 1px 1px rgb(24 32 28 / .04)` | The only elevation |
| Editorial `--paper` / `--ink` / `--muted` / `--rule` | `#fffff5` / `#111111` / `#666660` / `#e0e0d8` | Page-level chrome outside the working surface (`assets/somi/tokens/tokens.css`) |

### Contrast, computed for this document (WCAG 2.x relative luminance)

| Foreground | page | surface | surface-2 | surface-3 |
|---|---:|---:|---:|---:|
| `#111111` ink | 18.77 | 17.63 | 16.41 | 15.10 |
| `#18201c` fg | 16.54 | 15.53 | 14.46 | 13.30 |
| `#45463f` fg-2 | 9.48 | 8.91 | 8.29 | 7.63 |
| `#62635a` fg-3 | 6.05 | 5.68 | 5.29 | 4.86 |
| `#666660` muted | 5.74 | 5.39 | 5.02 | 4.62 |
| `#246e3a` ok-text | 6.20 | 5.82 | 5.42 | 4.99 |
| `#875814` warn-text | 6.07 | 5.71 | 5.31 | 4.89 |
| `#84857a` line-strong | 3.72 | 3.49 | 3.25 | 2.99 |
| `#ff3333` red | 3.62 | 3.40 | 3.16 | 2.91 |
| `#e3e3d2` line | 1.29 | 1.21 | 1.13 | 1.04 |

Also: paper on `#1d2521` 15.59; ok-text on ok-tint 5.52; warn-text on warn-tint 5.46. These are arithmetic on the hex values, not pixel measurements of a rendered page.

Consequences [derived]:

- Every text token passes 4.5:1 on every surface. The tightest pair is muted on surface-3 (4.62).
- `--line` is decoration only. It cannot be the sole boundary of an input, toggle or focus state.
- `--line-strong` is below 3:1 on `--surface-3` (2.99). Use `--fg-3` for control boundaries there.
- Red is 3.62:1 on paper, matching the guide's "3.6 to 1" (`guide/avenza/README.md:34`). Never text.

### One primary action

[guide] The cockpit has a single graphite action; the secondary is an outline in `--line-strong` (`guide/lp-system/01-…md:55,60`). The guide draws the primary with a two-stop graphite gradient and an inset highlight. [derived] Use flat `#1d2521` with `#fffff5` text here. The sheen is the only gradient the guide allows and is not needed. One primary action per view; everything else is outline or text.

Orange `#ff6c0a` and red cursors are exceptions for the marketing page only (`guide/lp-system/09-…md:30-33`). Neither appears in this app.

### Evidence tones [derived]

The guide supplies two tinted pairs, ok and warn. It has no blue, violet or red status colour. The app's tone semantics in `src/modules/design/README.md` (Rules 2 to 4) are sound and stay; only the colours change:

| Tone | Meaning (unchanged) | Brand treatment |
|---|---|---|
| `positive` ✓ | Arithmetic compared with the Receita calculator, nothing else | `--ok-tint` / `--ok-text` |
| `caution` ≈ | Estimate, pilot result, needs human review | `--warn-tint` / `--warn-text` |
| `info` § | Statutory fact, recorded replay | `--surface-2`, `--fg-2`, solid `--line-strong` border |
| `speculative` ? | Hypothetical scenario | `--page`, `--fg-2`, dashed `--line-strong` border |
| `critical` ! | Mismatch, parse failure | `--page`, `--fg`, 1 px solid `--fg` border, weight 500. Ink, not red. |
| `neutral` · | Own model, out of scope | `--surface`, `--fg-3` |

Glyph and text carry the meaning; colour is never the only signal. Estimated post-2026 rates stay in `caution` and never in `positive` or `info`.

### Charts [guide + open]

The guide says charts are drawn in ink (`guide/avenza/README.md:31`). It gives no series palette. [derived] Distinguish the five tax series (legacy, CBS, IBS, IS, credit) by direct label and by fill pattern (solid, hatch, dots, outline) in `--fg`, `--fg-2`, `--fg-3`, and keep the value table as the primary reading. Replace the hues at `src/modules/design/tokens.css` `--sf-viz-*`. No series is red.

### Dark theme [open]

The guide defines inverse logos but no dark product palette. `src/modules/design/tokens.css` has one of its own. Ship light as the branded theme. A dark theme, if kept, is not brand-specified and should not be the default.

### What must be removed

Measured in `src/app/globals.css` at `9de366f`: ground `#07100f` with two radial gradients and one linear (lines 26-28), accent `#5ee5a7` with glow shadows (51, 68), `--radius: 22px`, `backdrop-filter: blur(18px)` (45), a blurred blob (80), uppercase tracked eyebrows (60, 81), font weights 800 to 950. All conflict with §1 to §4.

## 3. Typography

### Faces

| Role | Face | Source |
|---|---|---|
| Wordmark | Outlined vectors, not a font | [guide] `guide/avenza/README.md:38` |
| Product UI and headings | Satoshi | [guide] `guide/somi/README.md:30` |
| Identifiers, hashes, law references | Monospace. JetBrains Mono on the landing page. | [guide] `guide/lp-system/01-…md:79` |

[open] `guide/lp-system/01-…md:78` sets the embedded cockpit in Instrument Sans, while `guide/somi/README.md:30` says Satoshi across product UI. The Somi pack is the product authority, so Satoshi wins here. Do not add Instrument Sans.

### Satoshi licence: read before shipping any font file

Verified on 2026-11-30:

- `somi-lp/src/fonts/Satoshi-Variable.ttf` (127,420 bytes, sha256 `02ad1319…1140ff`) is byte-identical to `Fonts/TTF/Satoshi-Variable.ttf` in the official Fontshare download (`https://api.fontshare.com/v2/fonts/download/satoshi`).
- That download carries `License/FFL.txt`, "ITF Free Font License (FFL) Version 2.0 - 17 Aug 2026" (sha256 `145e7fe2…f554`). The Fontshare API lists Satoshi with `license_type: "itf_ffl"`.
- No licence file came with the brand pack copy. The guide itself says the licence is unchecked (`guide/README.md:12`, `guide/lp-system/09-…md:111`).

What the licence text says (a reading, not legal advice):

- §01 permits commercial use free of charge, self-hosting on your own site with `@font-face`, and using the font for logos and wordmarks.
- §02 forbids distributing the font software to anyone else, and names repositories and publicly accessible servers. It also forbids subsetting, format conversion and metadata changes. Third parties must get their own copy from Fontshare.
- §06: the Fontshare API has no availability guarantee.

`github.com/caiotheodoro/somi-fiscal` answered HTTP 200 without credentials on 2026-11-30, so the repository is public. Rules:

1. **Never commit a Satoshi file** (ttf, otf, woff, woff2, base64) to this repository. The Apache-2.0 `LICENSE` cannot relicense it.
2. **Default: ship no font file.** `font-family: "Satoshi", ui-sans-serif, system-ui, sans-serif` (the pack's own `--somi-font`). Satoshi renders where installed; elsewhere the system face does. No network request, no licence exposure, and it keeps `src/modules/design/contrast.test.ts:78` passing (no `url(`, no `@font-face`).
3. **Optional, owner's decision: self-host at deploy.** A build step fetches the official `Satoshi-Variable.woff2` (42,588 bytes, sha256 `e739aff9…3eb47f` in today's download) from Fontshare into a git-ignored directory and the site serves it unmodified. This fits §01 as read above. Whether `next/font/local` leaves the file byte-identical is not verified; a plain `@font-face` to a file in `public/` avoids the question. Adds about 42.6 kB to first load; the effect on measured performance is not known.
4. **Not recommended: the Fontshare CSS API** (`https://api.fontshare.com/v2/css?f[]=satoshi@400,500,700`, HTTP 200 today). It is a third-party runtime request, which breaks the static, offline floor.

The identity does not depend on the font loading: the logo is vector either way.

Monospace: use the system stack already in `--sf-font-mono`. JetBrains Mono is OFL 1.1 (checked in `google/fonts` `ofl/jetbrainsmono/OFL.txt`) and could be committed, but it is not required.

### Setting type

| Rule | Source |
|---|---|
| Body 16 px, weight 400, line height about 1.42 to 1.44 | [guide] `guide/avenza/README.md:38`, `somi-lp/src/components/somi/somi-base.css:23` |
| Headings weight 500, tracking -0.04em, tight leading. No weight above 500 for headings. | [guide] `assets/somi/tokens/tokens.json` |
| `font-variant-numeric: lining-nums tabular-nums` on the app root. Satoshi's default figures are proportional, so this must be set. | [guide] `guide/lp-system/01-…md:83` |
| `text-wrap: balance` on headings, `pretty` on paragraphs | [guide] `guide/lp-system/01-…md:84` |
| Sentence case everywhere. No uppercase tracked labels. | [derived] |
| Smallest text 12 px. The landing page's 10 px uppercase mono eyebrow is not for a working tool. | [derived] |
| Monospace only for things a reader may copy or compare: sha256, commit, rule id, article reference. Wrap with `overflow-wrap: anywhere`. | [derived] |
| Money right-aligned, tabular, formatted as the artifact gives it. Do not re-round. | existing rule, `src/modules/design/README.md` Rule 5 |

[derived] App heading scale, kept well under the landing page's 88 px display: page title `clamp(28px, 3.2vw, 40px)`, section title `clamp(20px, 1.8vw, 24px)`, panel title 16 px/500, key figure `clamp(28px, 3vw, 40px)`/500 tabular. The current `h1` at up to 86 px with -0.075em tracking (`src/app/globals.css:61`) is landing-page scale and should come down.

## 4. Layout

| Rule | Source |
|---|---|
| Structure with hairlines and a tonal step (`--page` to `--surface`), not shadows. `--shadow-card` is the only elevation, for a panel that needs a decision. | [guide] `guide/lp-system/01-…md:59` |
| Radius: 0 for page chrome (header, footer, section rules); inside the working surface 12 px panels, 8 px result blocks, 6 px nav items and tables, 4 px chips, 999 px pills. | [guide] `guide/lp-system/01-…md:121-123` |
| Gutter `clamp(18px, 3.4vw, 48px)`. | [guide] `somi-lp/src/components/somi/somi-base.css:17` |
| Check at 1440 px and 390 px. A narrow screen gets its own layout, not a scaled desktop. | [guide] `guide/lp-system/09-…md:58,83` |
| Order the page by the reader's task: inputs and year, result, proof and citations, coverage and caveats, replay evidence, export. | [derived] |
| No hero. The first screen is the working tool with a one-line statement of what it computes. | [derived] |
| A number never stands alone: unit, year, and status (statutory, estimated, hypothetical) sit beside it. Four metric tiles in a grid (`ProductApp.tsx:193-197`) become rows of a table. | [derived] from the proof rule at `guide/lp-system/05-…md:17-18` |
| Caveats sit next to the figure they limit, in body-size text. | [derived] |
| Tables: header in `--fg-3` with a `--line-strong` rule, rows separated by `--line`, no zebra. | [guide] `guide/lp-system/01-…md:53-55` |

## 5. Voice

[guide] `guide/avenza/README.md:90`, `guide/lp-system/05-…md:11-20`: Brazilian Portuguese, plain and exact. The number first, then what was done, then what is needed from the person. "você". No exclamation marks, no talk about AI, no generic SaaS filler. Every metric carries its unit and its limitation.

[derived] For this app:

- Say what was computed and from what: "Calculado pelo motor contabench a partir de …", with the artifact hash available.
- A model is named by its recorded name and described as a recording: "resposta gravada", "replay". Never "a IA analisa", "ao vivo", "em tempo real".
- Split payment is described as provided for in law and not yet in operation. Post-2026 rates are "estimativa" or "alíquota de referência", never settled.
- Pilot results are "piloto, conjunto dev" with the count. State which accuracy measure is shown.
- One language per string. English in Portuguese UI needs a Portuguese equivalent or `lang="en"`.
- Unknown stays "não medido" or "não verificado".

Strings in `src/components/core/ProductApp.tsx` at `9de366f` that break these rules, with a direction (final wording belongs to the owning lane):

| Line | Now | Problem | Direction |
|---|---|---|---|
| 19 | "Time machine fiscal" | English, eyebrow | Plain section heading, e.g. "Ano a ano, 2025–2033" |
| 48 | "IA versus motor — replay real" | Hype framing | "Respostas gravadas de modelos e o cálculo do motor" |
| 67 | "evidência antes da narrativa" | Slogan | Name the content: "Evidências e limites" |
| 133 | "laboratório explícito de cenários" | Filler adjective | "Cenários hipotéticos" |
| 149 | "human sign-off" | English | "Conferência por profissional habilitado" |
| 171 | "zero login · static-first" | English jargon in a pill | Drop, or "Sem login. Dados estáticos." as text |

## 6. Motion

| Rule | Source |
|---|---|
| Easing `--ease-out: cubic-bezier(0.23, 1, 0.32, 1)` for entrances and press release; `--ease-in-out: cubic-bezier(0.77, 0, 0.175, 1)` for things that move. No bounce. | [guide] `guide/lp-system/04-…md:13-14` |
| Controls: `transition: transform 160ms var(--ease-out), color 160ms ease, background-color 160ms ease`; press `scale(0.97)`. | [guide] `guide/lp-system/04-…md:47-48` |
| Hover styles inside `@media (hover: hover)`. | [guide] `guide/lp-system/04-…md:49` |
| Animate only `transform` and `opacity`. | [guide] `guide/lp-system/04-…md:56` |
| Under `prefers-reduced-motion: reduce`, show finished states. No content may depend on animation to be read. | [guide] `guide/lp-system/04-…md:68` |
| Sound is off. | [guide] `guide/avenza/README.md:86` |
| No scroll reveals, no autoplay, no parallax, no marquee, no typing effect, no count-up on tax figures. A figure appears at its final value. | [derived] |
| Motion is allowed where it confirms a user action: year change, disclosure open, tab switch, copy confirmation. Up to 200 ms. | [derived] |
| A replay advances only when the user asks, and is labelled as recorded while it plays. | [derived] |
| `scroll-behavior: smooth` only outside reduced motion. | [derived] |

## 7. Accessibility

| Rule | Source |
|---|---|
| Focus ring `2px solid` ink, `outline-offset: 3px`, on every interactive element. Ink is at least 13.30:1 on all four surfaces. | [guide] `somi-lp/src/components/somi/somi-base.css:32-36`; ratios §2 |
| The current rings fail on paper (`#5ee5a7` 1.58:1, `#75b8ff` 2.08:1 per `swarm/wiki2/accessibility-audit.md`). They must change with the ground. | measured by the accessibility lane |
| Text at least 4.5:1, control boundaries and focus indicators at least 3:1. See §2 for which tokens qualify where. | WCAG 2.2 AA |
| Interactive targets at least 44 px tall. | existing rule, `src/modules/design/README.md` Rule 6 |
| Inputs at 16 px or more, so iOS does not zoom. | [guide] `guide/lp-system/02-…md:136` |
| Logo: `role="img"` with `aria-label="Somi"` once; every other instance `aria-hidden`. | [guide] pattern in `assets/somi/react/logo.tsx` |
| Colour is never the only signal: tone has glyph and text; chart series have labels and patterns. | existing Rule 2 |
| `lang="pt-BR"` on the document; `lang="en"` on English fragments. | [derived] |
| Re-run `tests/e2e/accessibility.spec.ts` after the rebrand. Contrast results from the dark theme do not carry over. | [derived] |

Nothing here has been verified on a rebranded build. The contrast figures are computed from token values only.

## 8. What to take from somi-lp

`somi-lp/src` is the Somi landing page (private upstream; `guide/lp-system/09-…md:3`). It is a marketing page. Take its foundations and leave its theatre.

| Source | Decision | Why |
|---|---|---|
| `brand/tokens.css` (colours, easing, `[data-mark-tone]`) | Reuse | The token contract the marks read |
| `components/somi/somi-base.css` lines 3-58 (root tokens, focus ring, control transition, tabular numerals) | Reuse, minus `.sm-mono` | Foundation |
| `components/somi/platform-stage.css` lines 9-24 (`--ps-*` retinted Lime palette) | Reuse the values | Same values as the guide's cockpit table |
| `components/somi/somi-logo.tsx`, `assets/somi/react/logo.tsx` | Reuse | Official mark and lockup |
| `components/somi/avenza-wordmark.ts` | Reuse in the footer signature only | Official letters, never retyped |
| `components/somi/motion.ts` `EASE_OUT`, `EASE_IN_OUT`, `usePrefersReducedMotion` | Reuse the constants; the app already has `src/components/a11y/usePrefersReducedMotion.ts` | No new dependency |
| `.sm-cta-solid`, outlined secondary | Reuse the pattern with `#1d2521` | One primary action |
| `app/globals.css` reset layer | Reject as a whole | Sets `outline-color` to red at 50% (line 14), against the mark-only rule |
| `.sm-mono` (10 px uppercase, 0.08em) | Reject | Too small; uppercase eyebrow |
| `.sm-h2` at up to 76 px | Reject the scale | Landing-page display size |
| `cursor-crew.tsx`, `somi-cursor.tsx`, `cursor-swarm.*` | Reject | Named agents doing work implies live agents; red and orange are marketing-only |
| `pulso-hero.*`, `pulso-desk.ts` (55-item living desk) | Reject | Decorative activity with mock content |
| `fiscal-avalanche.*` | Reject | Scroll-scrubbed, sticky 290vh; unsupported urgency |
| `news.tsx` | Reject | The guide records invented headlines under real mastheads and an unresolved rights check (`guide/lp-system/08-…md:89`) |
| `platform-stage.tsx` | Reject | Mock product screens; this app shows real artifacts |
| `pulso-footer.*` ASCII canvas | Reject the canvas; keep the "por avenza" signature | Animated noise next to tax evidence |
| `somi-access-form.tsx`, `app/api/contact/route.ts` | Reject | Lead capture and a server route; the app is static with no login |
| `framer-motion` (in `somi-lp/package.json`) | Reject | A new dependency; CSS transitions cover §6 |
| `fonts/Satoshi-Variable.ttf` | Do not copy into the repo | §3 |
| Dot-grid ground (`radial-gradient` tiles) | Reject by default | Decoration behind data |

Ideas worth keeping from the landing page, restated for evidence [derived]:

- "Every piece has a before and after status line. The status carries the meaning; the motion only gets you there." (`guide/lp-system/08-…md:57`). A year comparison should read as two labelled states.
- "The last click belongs to a person." (`guide/lp-system/07-…md:15`). The sign-off step is a statement of what a professional must still check, not a button that implies approval.
- Proof is a static snapshot with unit and limitation, linked to its source (`guide/lp-system/05-…md:17-24`). This is what `public/data/*.json` and its manifest already do.

## 9. Asset and licence cautions

- `swarm/brand/` is untracked and not ignored. It holds private landing-page source, the Satoshi TTF and three archives. It must not be committed to this public repository.
- The Avenza name and the dot mark have not been cleared as trademarks (`guide/avenza/README.md:103`). Whether the logo files may sit in a public Apache-2.0 repository, and under what notice, is the owner's decision. If they are committed, state that the marks are not covered by the code licence.
- Outlet logos and mock headlines from the landing page are not to be used (`guide/lp-system/08-…md:89`).
- `guide/somi/README.md` refers to `guidelines/index.html`, `states/`, `menubar/`, `avatars/`, `motion/`, `sound/` and `contact-sheet.png`. None of these were copied to `swarm/brand/`; they were not reviewed.

## 10. Checklist for a rebranded screen

- [ ] Ground `#fffff5`; no gradient, blur, glow or blob anywhere.
- [ ] Red appears only in the Somi mark.
- [ ] Logo is the official vector; "Fiscal" is text beside it; no "S" tile.
- [ ] One graphite primary action in view; the rest outline or text.
- [ ] No Satoshi file in git; font stack starts with `"Satoshi"` and falls back to system.
- [ ] Figures tabular, right-aligned in tables, each with unit, year and status.
- [ ] Sentence case; no uppercase eyebrow; nothing under 12 px.
- [ ] No exclamation mark; no "IA" as actor; no "ao vivo"; estimates labelled.
- [ ] Focus ring 2 px ink, 3 px offset, visible on every control.
- [ ] Reduced motion shows the finished state; no scroll reveal or autoplay.
- [ ] Checked at 1440 px and 390 px; accessibility spec re-run.
