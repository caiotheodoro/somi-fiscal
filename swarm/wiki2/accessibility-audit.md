# accessibility-audit — lane report

Date 2026-11-30 UTC. Full detail: `validation/accessibility-final.md`.

## Files written

- `tests/e2e/accessibility.spec.ts` (new, 745 lines, no new dependency; sha256 below)
- `validation/accessibility-final.md` (new)
- `swarm/wiki2/accessibility-audit.md` (this file)

Nothing else in the repo was edited. No install, commit, branch switch, server restart or process kill. Scratch scripts and evidence are in `/tmp/a11y/` (not retained).

## Verified facts (measured)

- Targets: production `https://somi-fiscal.vercel.app/` (HTML sha256 `f9d9f56d…2c99`) and local `out/index.html` built 13:09 UTC (sha256 `82397180…d79e`). Both gave identical results on every check.
- Chrome for Testing 156.0.8078.47 headless via `playwright-core` 1.65.1 from `node_modules`. axe-core 4.10.2 was fetched to `/tmp` and injected; not added to `package.json`.
- axe (WCAG 2.0/2.1/2.2 A+AA + best-practice): 0 violations at 1280 px in three states (initial, all disclosures open, scenario lab on); 54 rules passed. 1 violation at 320 px: `scrollable-region-focusable` on `.table-wrap`.
- axe could not judge contrast (398–532 nodes "incomplete", gradient background), so contrast was measured on pixels: 26 text runs in 5 groups fail 4.5:1, ratios 2.62–4.16:1.
- Keyboard at 1280x800: 49 Tab stops, no trap, 0 unreached controls, 0 stops without indicator, 0 covered by the sticky bar; skip link works; radio arrows, `aria-pressed`, `aria-current="step"`, `role="switch"` + `aria-checked`, slider `aria-valuetext` all behave.
- Structure: `lang="pt-BR"`, one `main`, one `h1`, 19 headings with no skipped level, named navs, no duplicate ids, all controls named.
- Reflow: no page-level horizontal scroll at 320 px or at 640x400 (200% of 1280).
- Reduced motion: 0 animations, `scroll-behavior: auto`, 0 transitions over 50 ms.
- New spec typechecks under the repo `tsconfig` (`npx tsc --noEmit -p .`: 0 errors in the file).
- New spec result on prod and local: 8 passed, 2 failed, about 10 s.

## Violations found (owners are other lanes)

| # | WCAG | What | Where (commit `9de366f`) | Fix |
|---|---|---|---|---|
| 1 | 1.4.3 AA, fails | 5 low-contrast text groups | `globals.css:81` `.mini-label` (`--dim #678178`); `TimeMachine.module.css:681` `.yearButton` and `:707` `.baselineTag`; `duel.module.css:6` `--duel-dim`; `ScenarioLab.module.css:6` `--lab-warn` | Use tokens ≥ 4.5:1; stop stacking `color-mix(currentColor …)` |
| 2 | 2.1.1 A, fails | Scorecard table not keyboard-scrollable at 320 px | `ProductApp.tsx:98` | `role="region" aria-label tabIndex={0}` + focus outline |
| 3 | ARIA 1.2 | `aria-label` on roleless `div` | `ProductApp.tsx:186` | `role="group"` or remove |
| 4 | 1.3.1 advisory | `th` without `scope`; 5 tables unnamed | `ProductApp.tsx:100`, duel disclosures | `scope="col"`, `<caption>` |
| 5 | 1.4.12 defect | text-spacing override → 370 px wide page at 320 | `globals.css:56` `.status-pill` nowrap; proof header +2 px | allow wrap / `min-width: 0` |
| 6 | 1.1.1 minor | decorative "S" and "✓" read aloud | `ProductApp.tsx:167`, `:147` | `aria-hidden="true"` |
| 7 | minor | 16 px nav links; no `scroll-margin-top`; oversized live regions; unnamed focusable `<pre>`; English without `lang`; `title`-only hints | see final report | see final report |

## Inferences (not measured)

- Brand-token contrast, computed: `fg`/`fg-2`/`fg-3` pass text AA on all four warm surfaces (4.86–16.54:1). `line-strong #84857a` is 3.72/3.49/3.25/2.99:1, so it fails as a control boundary on `surface-3`. `line #e3e3d2` is 1.04–1.29:1 (hairline only). Red `#ff3333` is 2.91–3.62:1 (never text).
- Current focus-ring colours on paper: `#5ee5a7` 1.58:1, `#75b8ff` 2.08:1. The rebrand must change them; the keyboard test will catch it.
- Live-region verbosity is inferred from DOM mutations, not heard.

## Dead ends

- axe `color-contrast` is undecidable on this page (gradients); replaced by pixel sampling.
- First computed-style contrast probe assumed a white base under transparent backgrounds and was wrong on the dark theme; discarded.
- First focus-ring check sampled the 1 px visually hidden radio input and reported 1:1; fixed to use the visible label.
- First contrast pass flagged visually hidden text; fixed by skipping clipped 1–2 px boxes.

## Integration risks

- `npm run test:e2e` now has 2 failing tests until findings 1 and 2 are fixed. `npm run validate` does not run e2e and is unaffected. The failures are real and there is no allow-list.
- The contrast and focus-ring tests are palette-sensitive by design. Run them on the rebuilt `out/` after the core, time-machine, duel and scenario-lab rebrand lanes land.
- The local `out/` audited here predates all working-tree edits by other lanes.
- The spec's checks were not exercised against a deliberately broken page (no negative control), except that they did detect the real defects above.
- No screen reader, no other browser, no human review. No WCAG conformance is claimed.

Spec sha256 at hand-off: `31f111ba04d916cb4aae177d9b80ec2894c3c75a074abd8c5dcf3285737bcf3b`
