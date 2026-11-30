# conf-brand — brand conference report

Date 2026-11-30. Conference lane, read-only on product code. Wrote only this file. No commit, install, branch switch, deletion or artifact regeneration. This report writes "parent brand" instead of the parent company's name (it survives only inside two file names, which adds two hits to the gate), because `scripts/compliance/config.json:5-8` flags that word at error level in every scanned file, `swarm/` included.

## Method

- Read the guide (`swarm/brand/guide/README.md`, `somi/README.md`, parent `README.md`, `lp-system/01` and `09` in full; `03`, `04`, `08` by heading and rule grep), `swarm/brand/assets/somi/tokens/tokens.css`, the mark and lockup SVGs, and `docs/BRAND.md`.
- Read in full: `avenza-brand-analysis`, `core-rebrand`, `brand-asset-integration`, `duel-brand-polish`, `time-machine-rebrand`, `proof-scenario-rebrand`, `orchestrator-state`, `regrade-baseline`. The other 15 wiki2 reports were read by grep for brand, colour, font and contrast lines only, not line by line.
- Built the current working tree in an isolated copy (`/tmp/conf-brand-build`, sources rsynced without `swarm/`, `node_modules` symlinked) so the shared `.next/` and `out/` were not touched. `tsc --noEmit` passed there; `next build` passed (`/` 70.3 kB, first load 173 kB).
- Served the copy's `out/` on port 47712 under `timeout 900` (ends on its own) and ran a computed-style probe plus full-page screenshots in headless Chrome at 1440×900 and 390×844. Output: `/tmp/conf-brand-shots/` (`probe-1440.json`, `probe-390.json`, `full-*.png`, `seg-*.png`, `mob-*.png`). All five 1440 segments were inspected by eye; of the 390 px page only the first quarter (`mob-0.png`).

## Verdict

The integrated page is on brand in its foundations. No P0 brand defect was found. What remains is one policy conflict the owner must settle (A1), four small visual drifts with one-line fixes (B1–B4), and a set of judgement calls where the guide is silent (C).

## Verified facts (rendered page, 1440 px unless stated)

1. Ground is `#fffff5`; every text colour on the page is one of five tokens: `#18201c` (560 text nodes), `#45463f` (254), `#62635a` (68), `#246e3a` (35), `#875814` (3), plus paper on the two ink fills.
2. Red `#ff3333` resolves on exactly six elements: the `g.brand-dots` group and its five `rect`s. No text, border, background or outline uses it.
3. One `.button-primary` on the page. It is the only element with a `background-image`, and its gradient and inset highlight are the guide's own primary-CTA recipe (`lp-system/01` §1.4).
4. No `text-transform: uppercase` on any rendered text node. No exclamation mark in any leaf text node.
5. No decorative shadow: the eight other `box-shadow` uses are 1 px inset selection rings or the sticky-column edge.
6. Motion is limited to 120–200 ms transitions on colour, border, transform, and one `width` (B4). No keyframe animation is rendered.
7. No page-level horizontal scroll at 1440 or 390 (`scrollWidth == clientWidth`). No page error in either run.
8. Top bar 57 px; lockup renders 81.6 × 22 px, matching the guide's 22 px Somi logo (`lp-system/08` line 111).
9. `src/app/icon.svg` is byte-identical to the pack favicon (sha256 `8fd887e4…6c2e3c`, per `core-rebrand`; not re-hashed here).
10. The built CSS (two files, 43,998 and 11,961 bytes) contains none of `#5ee5a7`, `#07100f`, `#7c3aed`, `#1d4ed8`, `#0f766e` and no `uppercase`. The old dark palette is not shipped.
11. Satoshi is not installed on this VM (`fc-list`); the screenshots render the system sans. JetBrains Mono is installed here, so mono text is not representative of a machine without it.
12. `python3 scripts/compliance/check_private_marks.py` reports 230 error lines. Outside `swarm/` they are `docs/BRAND.md` (18 lines), `src/modules/duel/duel.module.css:2` and `tsconfig.tsbuildinfo:1`.
13. `.gitignore` and `tsconfig.json` do not mention `swarm`. `public/brand/` is referenced by no file in `src/`, `README.md`, `PROVENANCE.md`, `docs/*.md` or `submission/*.md`.

## A. Policy conflicts (owner decision; no code fix is safe without it)

| # | Finding | Evidence | Minimal correction |
|---|---|---|---|
| A1 | The repo's own gate forbids the parent brand name, and `PROVENANCE.md:15` promises none of its marks. The rebrand now ships the Somi mark and lockup in the header and favicon, and `docs/BRAND.md` names the parent 18 times. | Fact 12; `scripts/compliance/config.json:5-8` | Either (a) amend `PROVENANCE.md:15` and the gate to permit the Somi mark and name the licence carve-out for marks, or (b) keep the policy and move `docs/BRAND.md` under `swarm/` (still flagged) or out of the repo. In both cases reword `duel.module.css:2` ("Somi/… product direction" → "Somi product direction"). |
| A2 | The guide puts the parent signature ("por …", letters only, 8 px) in the footer. The footer has none. | `lp-system/08` line 111; `ProductApp.tsx:318-321` | Blocked by A1. Do nothing until the policy changes; if it does, add the signature from `somi-lp/src/components/somi/avenza-wordmark.ts`. Its absence is not an anti-pattern. |
| A3 | Satoshi is named first in the stack and not shipped, so no visitor without it installed sees the brand face. | Fact 11; `globals.css:33` | Owner's call between the name-only stack (current) and deploy-time self-hosting, as set out in `docs/BRAND.md` §3. Do not commit a font file. |
| A4 | `swarm/brand/` (private landing-page source, Satoshi TTF, three archives) is untracked and not ignored. | Fact 13 | Add `swarm/brand/` to `.gitignore` before any `git add`. `tsconfig.json` should also exclude `swarm` (22 type errors reported by `duel-ui-upgrade` and `dependency-upgrade`). |
| A5 | `public/brand/` (17 files, 33,931 bytes, with `README.md` and `SHA256SUMS` served publicly) is used by nothing; the header inlines the lockup and the favicon is `src/app/icon.svg`. `somi-tokens.json` raises a provenance warning. | Fact 13; `brand-asset-integration` risks 2–3 | Either wire `apple-touch-icon.png` and `favicon-32x32.png` through `metadata.icons` in `src/app/layout.tsx` (prefix `BASE_PATH`), or do not ship the directory. Subject to A1. |

## B. Drifts from the guide still present (exact, small)

| # | Anti-pattern | Where | Guide | Minimal correction |
|---|---|---|---|---|
| B1 | Module headings are weight 600; shell headings are 500. On one page `h3` appears at 500 (evidence cards) and 600 (time machine, proof, duel). Five rules use 700. | Rendered: `TimeMachine_sectionTitle` 16/600, `_subTitle` 13/600, `ProofDagExplorer_title` 18/600, duel `h3` 20/600, `ScenarioLab_title` 18/600. 700 at `TimeMachine.module.css:321, 478, 806`, `ProofDagExplorer.module.css:313`, `duel.module.css:227` | Headings in Medium; `docs/BRAND.md` §3 "no weight above 500 for headings" | Set heading selectors to `font-weight: 500` (`TimeMachine.module.css:104, 113`, the `.title` rules in the other three modules, `duel.module.css` `.top h3`). Bring the 700s to 600. Keep 600 for totals and selected year. |
| B2 | The wordmark letters are drawn in `currentColor`, which resolves to `--fg` `#18201c`. The official lockup fills them `#111111`. | `ProductApp.tsx:26`; `assets/somi/logo/somi-lockup.svg` has exactly two fills, `#111111` and `#ff3333` | "Use the lockup file"; ink `#111111` | `fill="#111111"` on that `<g>`, or `.brand-lockup { color: #111111; }` in `globals.css:137`. Add `forced-colors` handling for the letters if hard-coded. |
| B3 | Text under 12 px in 60+ nodes: section index 11 px, proof `scopeTag` 11 px, lab badge 11 px, duel `pickNote` 11.52 px, inline `code` and `.mono` 11.0–11.8 px. | `globals.css:194` (11 px), `:111` (`0.9em`), `:213` (`0.86em`); `ProofDagExplorer.module.css:340` and `ScenarioLab.module.css:314` (`0.6875rem`); `duel.module.css:219` (`0.72rem`), `:41` (`0.86em`) | Guide body is 16 px; the 10 px mono eyebrow is a landing-page device. 12 px floor is `docs/BRAND.md` §3 [derived] | `0.6875rem` and `0.72rem` → `0.75rem`; section index `11px` → `12px`; `code`/`.mono` `0.86em`/`0.9em` → `0.92em`. |
| B4 | The composition bar animates `width`. | `TimeMachine.module.css:562` | Animate only `transform` and `opacity` (`lp-system/04` §3) | Delete the transition (the value changes on a user action and can snap), or switch to `transform: scaleX()`. |
| B5 | Focus ring offset is 2 px. | `globals.css:117-119` | `somi-base.css:32-36` uses 2 px ink at 3 px offset | `outline-offset: 3px`. Re-run the 1.4.11 ring test, which is palette- and geometry-sensitive. |
| B6 | Portuguese copy calls the same thing "motor" in the shell, time machine and duel, and "engine" in the proof explorer (11 strings). | `ProofDagExplorer.tsx:46, 47, 50, 52, 54, 163, 178, 186, 196, 353, 359` | Plain, exact pt-BR; one language per string | Replace "a engine" with "o motor" in those strings (gender agreement changes: "emitida pela engine" → "emitida pelo motor"). `proof-dag.test.tsx` and the e2e spec should be grepped for the old strings first; not done here. |

## C. Judgement calls (guide silent or two readings; flagged, not prescribed)

1. **Hero scale.** `h1` renders at 72 px and section `h2` at 38 px (`globals.css:147, 195`). This is the landing page's display scale, lowered. `docs/BRAND.md` §3–4 asks for no hero and a 28–40 px page title, but tags that [derived]. The brief allows strong editorial hierarchy where it serves the evidence. The hero's right half is a real ledger from the artifact, not a stat card, so the composition is defensible. If density is preferred: `h1` to `clamp(32px, 3.6vw, 48px)` and hero padding 56/48 → 32/32, which brings the simulator above the fold at 1440×900 (today the fold ends at the first row of preset cards).
2. **Blue.** `--info-text` and `--tm-ibs` `#2f5a7d` (`globals.css:29, 80`) and `--err-text` `#8f2b1f` (`:28`) are not guide colours; `core-rebrand` says so. The parent pack says charts are ink. On the page the blue carries the IBS bar segment, the 2029–2033 era marks and the "statutory" badge border. Every use also has a text label, so it is not the only signal. Ink-only alternative: IBS as a hatched ink segment. This costs a pattern and a contrast re-check; not a one-line change.
3. **Card inside card.** `ProductApp.tsx:90` and `:115` wrap the time machine and the duel in `.card` (1 px line, 12 px radius); inside, the modules draw their own bordered panels, and the time machine nests a bordered warning note in a panel in the card (three frames deep). Minimal change: drop the `card` class on those two wrappers. `time-machine-rebrand` risk 2 assumes the wrapper exists, so check padding after.
4. **Repeated coverage.** For one selected year the three coverage labels and the scope note render twice (time-machine `CoverageSummary`, proof header), and the estimated-rate warning three times (hero tag, time-machine warn note, proof note). Both module lanes kept theirs on purpose. `tests/e2e/golden-path.spec.ts` asserts the labels inside the proof root, so if one goes, remove the time-machine copy, not the proof one. Not run.
5. **Pills.** 999 px badges remain in the proof explorer (`ProofDagExplorer.module.css:129`) and the lab badge (`ScenarioLab.module.css:54`), while the shell and duel use 4 px tags. The guide permits 999 px pills inside the product surface, so this is inconsistency, not a violation. Pick one; 4 px matches the majority.
6. **English beside Portuguese.** The scenario lab prints both disclaimers in full English next to the Portuguese (deliberate, `scenario-rounding`). The duel prints artifact notes verbatim in English (deliberate, to avoid drift from the artifact). Headings keep "Proof-DAG citável" and "Scorecard real de pilotos" because the video pipeline selects on them. All defensible; together they make the page read as bilingual. "Scorecard real de pilotos" → "Resultados dos pilotos" is the cheapest gain if the video script is updated with it.
7. **"Duelo".** Nav and titles keep the duel framing for the e2e selector. It is the one piece of contest vocabulary on a page that otherwise says "comparado". Low priority.
8. **Two `h2` levels.** `ScenarioLab.tsx:255` renders its title as `h2` under the section's own `h2`. Heading-order issue, not brand; noted because it is visible as two competing titles.

## Dormant off-brand code (not rendered; fact 10)

- `src/components/a11y/a11y.css` and `contrast.ts`: old dark palette (`#5ee5a7`, `#75b8ff`, `#ffc857`).
- `src/components/evidence/evidence.module.css`: `#1d4ed8`, `#7c3aed`, `#b45309`, three uppercase tracked labels (lines 36, 92, 119), a 999 px pill.
- `src/modules/design/tokens.css`: teal light and dark themes.

Nothing imports them into the page (grep of `src/**/*.ts(x)`: only `ProductApp` is imported by `src/app/page.tsx`, and it imports the four modules alone). Their unit tests still pin the old palettes. No change is needed for the deploy; anyone wiring them later reintroduces eyebrows and off-palette hues. Deleting them is outside this lane's rules.

## Inferences (not verified)

- With Satoshi installed the wordmark-scale headings will set tighter than in these screenshots; line breaks in `h1` and `h2` were judged in the fallback face only.
- On a machine without JetBrains Mono the mono text falls to `ui-monospace`; widths of hash and rule-id cells were not checked in that state.
- B1–B5 are CSS-only and should not change any `data-testid` or string; this was reasoned from the selectors, not run.

## Dead ends and not done

- Playwright e2e, the accessibility spec and unit tests were not run by this lane. `core-rebrand` reported 40 pass, 3 skip, 2 fail (both in the duel count-table wrapper) on an earlier state of the tree; whether `duel-brand-polish` closed them is not known.
- Contrast was not re-measured; the token ratios in `docs/BRAND.md` §2 and the lane reports were taken as given.
- The 390 px page (15,866 px tall) was inspected only in its first quarter.
- The rendered guideline page (`guidelines/index.html`) was never copied to the VM, so no comparison against the pack's own contact sheet was possible.
- Dark mode, real devices, screen readers and Lighthouse: not measured.

## Integration risks for the orchestrator

1. `npm run validate` fails on the private-marks gate until A1 is decided. This is the only brand item that blocks the exit condition.
2. The submission video shows the pre-rebrand dark interface (`video-production` risk 1). Any brand claim in the submission should say so or the video should be re-shot.
3. `validation/accessibility-final.md` and `validation/performance-final.md` were measured on the old theme and old deployment; they do not describe this build.
4. Beat b21 of the video script and the strings "abrir simulador" → "Abrir simulador" no longer match the page (`core-rebrand` risk 5).
5. If B1–B6 are applied, owners are: B1/B4 time-machine, proof-scenario and duel lanes; B2/B3 (shell part)/B5 core; B6 proof-scenario.
