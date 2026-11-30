# duel-ui — replay-first model-vs-engine duel

Lane: implementation. Ownership: `src/modules/duel/**`. Nothing outside it was edited except this report.

## Status

The duel panel is built, typechecks and passes its 13 tests, but **it is not mounted**: the app shell
(`src/components/core/ProductApp.tsx`) still renders its own inline duel, which has a display bug (see
"Integration risks", item 1). Mounting is a one-line change the shell owner has to make.

## What was built

| File | Purpose |
|---|---|
| `src/modules/duel/DuelReplayPanel.tsx` | Client component. Props: `replay: DuelReplay`, optional `artifactSha256`, `initialTaskId`, `className`. |
| `src/modules/duel/duelMath.ts` | Display-only helpers: exact integer-centavo parsing/formatting, verdict per side, tally. No tax arithmetic. |
| `src/modules/duel/copy.ts` | All user-facing copy (pt-BR), in one file for legal review. Contains no numbers. |
| `src/modules/duel/duel.module.css` | Scoped styles; inherits shell colour, uses shell tokens `--accent-strong`, `--danger`, `--amber`, `--blue` with fallbacks. |
| `src/modules/duel/index.ts` | Barrel: `DuelReplayPanel` (named + default), `DuelReplayPanelProps`, helpers. |
| `src/modules/duel/duelMath.test.ts`, `DuelReplayPanel.test.tsx` | 13 vitest tests, run against the committed artifact. |

Mount:

```tsx
import { DuelReplayPanel } from "@/modules/duel";
import { duelReplay } from "@/lib/data";
<DuelReplayPanel replay={duelReplay} artifactSha256="<from artifact-manifest.json>" />
```

What the panel shows, per mandate:

- Caveat banner (`role="note"`, `data-testid="duel-caveat"`): recorded dev-pilot runs, not live, not a benchmark score.
  A second warning appears if `replay.status` is not `real_recorded_replay_runs_not_live`.
- Run metadata from the artifact: model id, split, seed, prompt variant, optional artifact hash.
- Example picker with a verdict dot per arm.
- Engine truth card: `primary_tax_brl` (fallback `net_cash_payable_brl`, same as the exporter), full
  ground-truth breakdown, proof steps with citations.
- Closed-book and oracle-statute cards: predicted amount, verdict badge, signed exact error, stated
  confidence, full 64-character prompt hash, cited rule ids (those matching an engine proof `rule_id`
  highlighted), the model's self-reported fields, raw output expander (`<details>`).
- Task prompt and input facts expander.

## Verified facts

- `public/data/duel-replay.json` sha256 is `ac18257dc5fdc98dbbb5a19bbb0fd7ad271ded6770708f2dd7d1f3fd922a6e3e`
  (`sha256sum`), matching `public/data/artifact-manifest.json`.
- Artifact header: model `opencode-go/deepseek-v4.1-flash`, split `dev`, seed 0, prompt variant 0, status
  `real_recorded_replay_runs_not_live`, 12 examples (10 `T6_transition_calc`, 2 `T7_temporal_trajectories`).
- The exporter (`scripts/export_static_data.py:269-336`) reads two contabench run files:
  - `results/llm_runs/opencode-go_deepseek-v4.1-flash_arm0_parametric_dev_s0_p0_k10.jsonl`
    sha256 `6b9e080c305d687ef3e6a865d0e98054ef14aa75130aa2afdac0e69e1ed2c4b9` → `closed_book`
  - `results/llm_runs/opencode-go_deepseek-v4.1-flash_arm1b_oracle_statute_dev_s0_p0_k10.jsonl`
    sha256 `4b33c5d7640f8d946c9e07bce38a8b3ce5363a5412e78eb6560bbca665956f4c` → `oracle_statute`
  - contabench HEAD at inspection: `9a708df74f5916ffdaad70efc75fec8c1f17c503`.
- Selection is by generator order (first 12 T6/T7 dev items that have both runs), not by outcome
  (`scripts/export_static_data.py:283-293`).
- `error_brl` is signed, prediction minus truth (`scripts/export_static_data.py:300-303`). For all 23
  sides with a numeric prediction, the recorded value equals the recomputed one to the centavo (test
  "records errors equal to prediction minus engine truth").
- `closed_book` sends the task prompt alone; `oracle_statute` prepends compiled statute text
  (`contabench/src/contabench/harness/api_runner.py:116-119`). The prompt hash is
  `sha256(SYSTEM_PROMPT + "\x00" + prompt)` (`api_runner.py:101-103`), so it is not the hash of `prompt_pt`.
- `dev_T6_0008` closed-book is the one unparseable side: `parsed_ok=false`, `raw_text=""`,
  `predicted_tax_brl=null`, `error_brl=null`, `confidence=null`.
- `raw_text` is truncated at 5000 characters by the exporter; the longest in this artifact is 1190, so
  nothing shown is truncated.

## Measurements

- `npx vitest run src/modules/duel`: 2 files, 13 tests, all pass.
- `npx tsc --noEmit --incremental false -p .`: no errors (whole repo, at the time of the last run).
- Tally the panel computes from the artifact at render time, for these 12 examples only: closed-book 3
  exact, oracle-statute 10 exact. Oracle-statute misses are `dev_T6_0000` (+R$ 939,30) and `dev_T6_0007`
  (+R$ 0,01). These counts are not hardcoded anywhere in the module.
- Visual check: server-rendered the panel with esbuild into `/tmp/duel-preview/`, loaded with the shell's
  `globals.css`, and screenshotted in headless Chrome at 1180 px (dark shell), 1200 px (light) and 390 px.
  Layout holds at all three; cards stack to one column on mobile.

## Not verified

- The panel inside the real Next app: no dev server or build was run (shared VM, no server restarts).
  Hydration and the CSS-module build path are untested in Next itself.
- Why `dev_T6_0008` closed-book is empty. The contabench README says 3 of 110 answers in that run hit the
  token budget, but the replay artifact does not say this item was one of them, so the panel only says
  the output could not be interpreted.
- Contrast ratios were judged by eye from screenshots, not measured.
- Interactive behaviour (clicking the picker, opening expanders) was not exercised in a browser; only
  server-rendered markup was tested.

## Dead ends

- A JSX render test under vitest failed with "React is not defined": there is no vitest config and
  `tsconfig.json` uses `jsx: preserve`, so esbuild falls back to the classic transform. Fixed inside my
  ownership with a default `React` import in `DuelReplayPanel.tsx` rather than adding a config file.
- `.root p { margin:0; padding:0 }` outranked `.caveat` padding; switched the reset to `:where()`.

## Integration risks

1. **The shell's inline duel shows invented values for the unparseable side.** In
   `src/components/core/ProductApp.tsx`, `money()` (line 13-15) maps `null` to `"0"`, and lines 239-240
   use `pct(confidence ?? 0)`. On `dev_T6_0008` the closed-book card therefore reads "R$ 0,00" and
   "Confiança declarada 0,0%" where the artifact has `null` for both. That conflicts with the
   no-fabricated-metrics boundary. `DuelReplayPanel` shows a dash and "Saída não interpretável" instead.
   Replacing `<Duel />` (line 419) with the panel fixes it; I did not touch the shell.
2. The inline duel also truncates the prompt hash to 12 characters and cited rules to 4; the panel shows
   both in full.
3. `globals.css` has element selectors (`details`, `summary`, `th`, `td`, `pre.raw`) that leak into any
   module. The duel CSS overrides the ones that affected it; new global element rules could shift it again.
4. `src/components/evidence/CaveatCard.tsx` exports a `ReplayCaveat`. If the shell mounts both it and the
   panel, the "recorded, not live" caveat appears twice. Harmless, but pick one.
5. Tests live beside the code (`src/modules/duel/*.test.ts[x]`) and are picked up by `npm test` with the
   default vitest include. If a vitest config later narrows `include` to `tests/unit`, they stop running.
6. If the exporter changes `status` or drops `primary_tax_brl`, the panel degrades visibly (warning
   banner, dash for truth) and the artifact tests fail, rather than rendering silently wrong.

## Conjectures

- English arm names are kept in parentheses ("closed-book", "oracle-statute") next to the pt-BR labels on
  the assumption that judges will cross-reference the contabench README. Easy to drop in `copy.ts`.
