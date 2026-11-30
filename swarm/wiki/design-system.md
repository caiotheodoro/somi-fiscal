# design-system

Lane: implementation. Writable ownership: `src/modules/design/**` plus this report. Repo state when written: branch `main`, HEAD `c4c3fbd`, design files untracked (nothing committed, per lane rules).

**Outcome:** a namespaced, dependency-free design system (tokens, scoped base, component classes, status-to-tone helper, contrast tests) is in `src/modules/design/`. It is not wired into the app; that is one import in `src/app/layout.tsx`, which is the integrator's file.

## Files written

| File | sha256 |
|---|---|
| `src/modules/design/tokens.css` | `7efff2083a7fe1703f9810d3c3ccead6bba6ce9fbe55834303e1c44d484a813b` |
| `src/modules/design/base.css` | `01051464bf7ce716e824a4f8ceb9085dd9704e705b0a96be71339f3aa5c942ab` |
| `src/modules/design/components.css` | `d8417fb5e22624f176e0fb65ed5f6c17a5d6c8ff8610d71f002ec54e5534d783` |
| `src/modules/design/bridge.css` | `8b143108c69d593a1b86839e68564f844efaa9de2ae0f00d804b64eb61cefae3` |
| `src/modules/design/index.css` | `937d58050a591ece63250d9be6bd80d7de73bbcfa1a6e87f1fc056cc926753d2` |
| `src/modules/design/status.ts` | `5be60cae00d0144ca1f7dd3def7f3cdfd2a045576af378653a93446c93060485` |
| `src/modules/design/contrast.ts` | `1bdca839b4246d04289812d7ad78a7d07a842146ec5df1a0d553b619e3e63ce6` |
| `src/modules/design/contrast.test.ts` | `3a1cb1b8810e1b64087eed4623e32d87798a0ec140f44c9c430fcf18d4358ffc` |
| `src/modules/design/index.ts` | `a6ea0efdeab11917dfa6b3edb91301c244c0959c073d7a0c2db2465bf851d01a` |
| `src/modules/design/README.md` | `297c50e34e9df0851b111bfbe6fac786dacedf61ca73e7f3fc5c180a00d4f9db` |

Component guidance, the tone table and the adoption steps are in `src/modules/design/README.md`.

## Verified facts

- **Tests pass:** `node_modules/.bin/vitest run src/modules/design` gives 1 file, 15 tests, 15 passed (vitest 2.1.9).
- **Typecheck is clean for this lane:** `tsc --noEmit --incremental false` reports 0 errors under `src/modules/design`. The one project error at the time was another lane's (`src/app/page.tsx` could not find `@/components/core/ProductApp`; that file has since appeared).
- **Contrast:** 84 foreground/background pairs are checked in each theme (168 checks), 0 failures. Floors are 7:1 for primary text, 4.5:1 for other text and tone foregrounds, 3:1 for strong borders, focus ring and chart series. Tightest pair is `--sf-color-text-subtle` on `--sf-color-surface-sunken` at 4.85:1 (light) and on `--sf-color-surface-raised` at 5.26:1 (dark). A separate Python implementation of the same formula (`/tmp/sf_contrast.py`, not in the repo) agreed.
- **Responsive render:** a sample page using every component was rendered in Chrome through Playwright at 1200 px and 360 px wide, light and dark. Horizontal page overflow was 0 px in all four, and no button measured under 44 px in either dimension. Screenshots are in `/tmp/sf-design/` (not in the repo).
- **No collisions:** every token is `--sf-*`, every class is `.sf-*`, and no rule targets `html` or `body`. Tests enforce all three, plus no `url()`, `@font-face` or remote reference in any stylesheet.
- **Status strings are bound to the artifacts.** A test reads `public/data` and fails if a status string has no entry in `status.ts`. Strings found:
  - `presets.json` (sha256 `3fafe4eb…756a`): coverage labels `Conferido com Receita` (45 rows), `Modelo próprio` (45), `Alíquota estimada` (35), `Alíquota estatutária` (10); `rate_schedule.label` = `official_baseline_est`.
  - `evidence.json` (`87087283…0c64`): `rfb_receipt.mode` = `live_rfb`.
  - `duel-replay.json` (`ac18257d…6e3e`): `status` = `real_recorded_replay_runs_not_live`.
  - `eval-scorecard.json` (`ac719566…54ab`): `status` = `pilot_dev_val_only_not_test_frozen`.
- **The green "verified" tone is reserved.** Only `Conferido com Receita` and `live_rfb` map to `positive`; unknown strings fall back to `neutral` and are shown verbatim. Both are tested.
- **Other lanes already read optional `--somi-*` variables** with their own fallbacks: `src/components/evidence/evidence.module.css` (10 variables) and `src/modules/scenario-lab/ScenarioLab.module.css` (5). `bridge.css` defines all 14 distinct names from the tokens.

## Measurements

Contrast of other lanes' hard-coded fallback colours against the two dark backgrounds in `src/app/globals.css` (`--bg` `#07100f`, `--panel-strong` `#10221f`):

| Source | Colour | on `#07100f` | on `#10221f` |
|---|---|---|---|
| evidence `--somi-tone-statutory` fallback | `#1d4ed8` | 2.87 | 2.47 |
| evidence `--somi-tone-bad` fallback | `#b91c1c` | 2.98 | 2.55 |
| evidence `--somi-tone-own-model` fallback | `#7c3aed` | 3.38 | 2.90 |
| evidence `--somi-tone-checked` fallback | `#15803d` | 3.84 | 3.30 |
| evidence `--somi-tone-estimated` fallback | `#b45309` | 3.84 | 3.29 |
| evidence `--somi-tone-unknown` fallback | `#6b7280` | 3.98 | 3.42 |
| duel `--duel-engine` | `#2b62c9` | 3.39 | 2.91 |
| duel `--duel-bad` | `#c2362b` | 3.54 | 3.04 |
| duel `--duel-warn` | `#a86400` | 4.12 | 3.53 |
| duel `--duel-good` | `#1f8a4c` | 4.40 | 3.78 |

All ten are below 4.5:1 on both backgrounds. With `tokens.css` + `bridge.css` and `data-theme="dark"`, every `--sf-tone-*-fg`, the accent and muted text measure at least 4.5:1 on `#07100f`, `#0d1c1a` and `#10221f`. The bridge fixes the evidence and scenario-lab modules; `--duel-*` are literals in `src/modules/duel/duel.module.css` and need that lane to change them.

## Conjectures (unverified)

- That the fallback colours above are actually painted as text directly on those backgrounds. I measured the colour pairs, not the rendered pages; some may sit on translucent panels or be used only for borders (where 3:1 is the bar).
- Colour-blind separation of the five chart series. They pass 3:1 against surfaces, but no CVD simulation was run. The README tells modules to label series directly.
- Behaviour in Windows forced-colors mode and in print. Rules exist for both; neither was rendered.
- That Next.js resolves the relative `@import`s in `index.css` when it is imported from the root layout. This is standard behaviour but no build was run from this lane.

## Dead ends

- Playwright's bundled Chromium is not installed on the box (`chromium.launch()` failed). Worked around by pointing `executablePath` at `/home/ubuntu/.local/bin/google-chrome`.
- Did not ship React components. Other lanes had already written their own markup and CSS modules by the time this lane inspected `src/`, so typed components would have had no callers; classes plus `statusDisplay()` are cheaper to adopt.
- Did not make dark follow the OS by default. Modules with hard-coded light colours would break; dark is opt-in via `data-theme`.

## Integration risks

1. **Visual direction conflict.** `src/app/globals.css` is a dark, high-glow theme (neon green `#5ee5a7` accent, radial gradients, 22 px radii, `Inter` named first). This design system is restrained and light by default. They coexist without collision, but the integrator has to choose: the README lists three adoption levels, the smallest being tokens + bridge with `data-theme="dark"` and no visual change beyond accessible tone colours.
2. **Tone semantics differ from the evidence lane.** Its fallback for "own model" is violet; here violet means hypothetical and "Modelo próprio" is neutral. The bridge maps `--somi-tone-own-model` to neutral. If the evidence lane wants a distinct hue there, that needs a decision.
3. **Seven variable namespaces are in use** outside this module: unprefixed globals, `--somi-*`, `--duel-*`, `--lab-*`, `--tm-*`, `--pd-*`, `--a11y-*`. Only `--somi-*` is bridged. `--tm-cbs/ibs/is/legacy` overlap the `--sf-viz-*` series tokens.
4. **Duplicate contrast helper.** `src/components/a11y/contrast.ts` exists alongside `src/modules/design/contrast.ts`. Not reconciled; neither imports the other.
5. **`contrast.test.ts` reads `public/data/*.json`.** If a regenerated artifact introduces a new coverage label or status string, this test fails until `status.ts` gets an entry. That is intended, but it couples `npm test` to the data lane.
6. **`.sf-root` on `<body>` overrides the body background** in `globals.css` (class beats element selector). Use adoption level 1 or 2 if the gradient background should stay.

## Commands run

Read-only inspection of `public/data`, `src/`, `contracts/release-contract.json`, `docs/SHARPENED-BRIEF.md`; `vitest run src/modules/design`; `tsc --noEmit --incremental false`; a Playwright screenshot script in `/tmp/sf-design`. No installs, commits, branch switches or edits outside ownership.
