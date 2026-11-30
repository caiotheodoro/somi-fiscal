# scenario-rounding

Lane: implementation. Ownership: `src/modules/scenario-lab/**` and this file. Nothing else was written in the repo.
Scratch files (config, dumps, screenshots) are in `/tmp/scenario-rounding/`, outside the repo.

## What changed

The Scenario Lab now states its rounding convention and its limits on screen, and shows the half-up alternative for the scenario on screen. The numbers it displays did not change: `calculateScenario` returns the same half-even centavos as before.

| File | Change | sha256 (first 12) |
|---|---|---|
| `src/modules/scenario-lab/scenarioMath.ts` | `calculateScenario` refactored onto a shared `pipeline(grid, div)`; new `analyzeScenarioRounding()` returns ties, the full pipeline under half-up, `differs`, `maxDiffCents`, `baseUsedBrl`, `baseSnapped` | `d78bbbc85e72` |
| `src/modules/scenario-lab/scenarioModel.ts` | `evaluateScenarioRounding()` (null when off or base invalid), `formatBrlHalfCentavo()`, `formatCentavos()` | `92a37bb4789b` |
| `src/modules/scenario-lab/copy.ts` | `SCENARIO_ROUNDING_NOTE_PT/_EN`, `SCENARIO_ROUNDING_STEPS_PT`, `SCENARIO_ROUNDING_ENGINE_PT`, panel labels | `8cc8c9b2fc61` |
| `src/modules/scenario-lab/ScenarioLab.tsx` | always-visible rounding note (pt-BR + en); per-scenario panel `data-testid="scenario-rounding"`; `empate` mark on tied rows; snapped-base line; `ScenarioLabChange.rounding` | `28aaf8d0cd80` |
| `src/modules/scenario-lab/ScenarioLab.module.css` | brand pass, see below | `78e7bd3058f9` |
| `src/modules/scenario-lab/index.ts` | exports for the above | `5fab54541a3d` |
| `src/modules/scenario-lab/scenarioLab.test.ts` | 11 new tests (20 in the file) | `dc7f21ff842b` |

Not touched: `public/data/scenario-vectors.json` (sha256 `b6c820e9139fbc1dd11ef99b229cea90e837e43ad64ec9e6cb5209658cf71e97`, equal to its entry in `public/data/artifact-manifest.json`), `scripts/export_static_data.py`, `tests/unit/scenarioMath.test.ts`, `ProductApp.tsx`. No artifact was regenerated.

### What the user sees

- Off (default): the existing disclaimers plus the rounding note. No amounts, no controls, no diagnostics.
- On, no tie: "Meio para o par e meio para cima dão os mesmos centavos neste cenário."
- On, tie: the tied row carries an `empate` mark; the panel prints the exact value, both roundings, the largest difference in centavos, and a four-row table (displayed half-even column against half-up), closing with "Nenhuma das duas colunas é valor de imposto."
- Base with a fraction of a centavo: a line says which centavo amount the calculation used.
- Under "Como é calculado": costs start from the already-rounded withheld amount, the total is a sum of rounded costs, and the tax engine has its own rounding policies that the lab neither reproduces nor checks.

Default-off is unchanged: `SCENARIO_DEFAULT_ENABLED = false`, `evaluateScenario` and `evaluateScenarioRounding` both return null while off.

## Verified facts

1. The committed tie is `scenario-vector-4`: 77.77 × 0.50 = 38.885. Half-even gives 38.88 (the artifact), half-up gives 38.89. Recomputed with Python `Decimal` in the contabench venv: all 5 vectors reproduce under `ROUND_HALF_EVEN`; under `ROUND_HALF_UP` only vector 4 fails, on `withheld_brl` alone.
2. The exporter rounds half-even because `Decimal.quantize(Decimal("0.01"))` is called with the default context (`scripts/export_static_data.py` lines 350–353). No statute or official source is cited for it there. The UI copy therefore calls it "uma escolha deste laboratório, não uma regra legal de arredondamento".
3. contabench itself uses more than one rounding function: `q_brl` half-up, `q_fiscal` half-even, `q_aliq_pp` half-even, `q_rate` half-up (`/home/ubuntu/repos/contabench/src/contabench/schema.py` lines 16–33). That supports the sentence "O motor fiscal tem políticas de arredondamento próprias" and is the reason the lab does not claim to match the engine's centavos.
4. A tie does not always change the result: 0.15 × 0.50 = 0.075 rounds to 0.08 both ways. The panel reports the tie and says the two conventions agree. Tested.
5. Without a tie on some line the two conventions cannot differ. Asserted on every sampled input (below).
6. `tsc --noEmit` reports 0 errors under `src/modules/scenario-lab/`.
7. `scripts/compliance/static_fallback_check.py`: `scenario.disclaimer` PASS, `scenario.vectors_self_consistent` PASS, `scenario.rounding_tie` WARN (14 pass, 2 warn, 0 fail overall). The WARN is the script reporting the tie in the artifact; it is expected to stay while vector 4 exists. Its message text ("a Math.round (half-up) TypeScript implementation will disagree") describes the old float code, not the current BigInt half-even code. That script is outside this lane.
8. `scripts/compliance/run_all.py --json`: no error or warning under `src/modules/scenario-lab/`; two pre-existing `info` entries on the banned-phrase list in the test file.

## Measurements

All run 2026-11-30 on the orchestrator VM, Node with vitest 5.1.2 / vite 8.4.0 as installed.

| Check | Result |
|---|---|
| `scenarioLab.test.ts` + `tests/unit/scenarioMath.test.ts`, with the scratch config described under "Integration risks" | 2 files, 38 tests, 38 pass |
| In-test seeded sweep inside `SCENARIO_BOUNDS`, production against an independent BigInt reference, both conventions | N=60000, 0 mismatches; inputs with a tie 1683; inputs where conventions differ 857; max per-line difference 1 centavo; max total difference 2 centavos |
| Separate cross-language check: 40000 seeded inputs dumped from `calculateScenario` / `analyzeScenarioRounding`, recomputed with Python `Decimal` (`ROUND_HALF_EVEN`, `ROUND_HALF_UP`), comparing amounts, tie list, `differs`, `maxDiffCents` | 0 mismatches; with tie 5814 (a quarter of inputs forced to 50%); differing 2914; total difference 0 / 1 / 2 centavos in 39640 / 347 / 13 inputs |
| Constructed 2-centavo case found by grid search and confirmed by the report | pass |

The "até 1 centavo por linha e até 2 centavos no total" sentence is scoped to the control limits. Argument: half-up never rounds below half-even; the withheld amount differs by at most 1 centavo; inside the limits rate × days ≤ 0.002 × 180 = 0.36, so each exact cost moves by less than 1 centavo and its rounding by at most 1; the total is the sum of two costs. The sweeps above agree and reach both bounds. Outside the limits (`calculateScenario` called directly with larger rate × days) the bound does not hold and the copy must not be reused.

Screenshots of the static markup with the module CSS, on paper `#fffff5` / `#18201c` at 900 px and 390 px and on the current dark shell colours at 900 px: `/tmp/scenario-rounding/{paper-tie,paper-off,paper-notie,dark-tie}.png`. Inspected by eye only; no contrast ratio was measured.

## Inferences

- The reason the previous swarm chose half-even was to match the Python generator, not a legal requirement. This is read from the comment in `scenarioMath.ts` and the exporter code; nobody recorded a decision.
- A reader who recomputes a Scenario Lab line in a spreadsheet will most likely get half-up (common spreadsheet `ROUND` behaviour). Not tested here.

## Limitations that remain, now disclosed

- Half-even against half-up: disclosed in the note and per scenario.
- Stepwise rounding: disclosed under "Como é calculado".
- Base snapped to the centavo: `scaled()` uses `Math.round(value * 100)` on a double before the exact arithmetic. For a base such as 10.005 the result (10.00 or 10.01) depends on the binary representation; it is neither half-even nor reliably half-up. The UI now prints the amount used. The test only asserts that the snap is reported, not which side it lands on.
- Display goes through `Number(cents) / 100` and `Intl.NumberFormat`; exact for amounts far beyond the UI's realistic range, not checked near 2^53 centavos.

## Dead ends

- Running the lane's test through the repo's own `vitest.config.ts` fails at import: see first integration risk.
- A static-markup test for the 77.77 at 50% tie is not possible, because the controls are internal state and the default share is 20% (cents × 20 can never leave a remainder of half a centavo). The markup test uses a base of 15.00, whose recovery cost is exactly 0.045; vector 4 is covered at the `analyzeScenarioRounding` level.
- No e2e run and no `next build`: the working tree holds other lanes' in-flight edits, and this lane may not start or restart servers.

## Integration risks

1. **Repo-wide, not caused by this lane:** with vitest 5.1.2 / vite 8.4.0 now in `node_modules` (uncommitted `package.json` change, vitest `^2.1.8` → `^5.1.2`), every test that imports a `.tsx` file fails to load: "Failed to parse source for import analysis … make sure to not set jsx to preserve". Reproduced on `src/modules/scenario-lab/scenarioLab.test.ts`, `src/modules/duel/DuelReplayPanel.test.tsx` and `src/modules/proof-dag/proof-dag.test.tsx`. `tsconfig.json` line 14 has `"jsx": "preserve"` (Next needs it). Adding `oxc: { jsx: { runtime: "automatic", importSource: "react" } }` to the vitest config made this lane's suites load and pass (that is the scratch config at `/tmp/scenario-rounding/vitest.config.mjs`). `vitest.config.ts` belongs to another lane; `npm test` and `npm run validate` will fail until it is fixed there.
2. `ScenarioLabChange` gained a required field `rounding`. It only affects code that constructs that type; `ProductApp.tsx` renders `<ScenarioLab />` without `onChange`.
3. `data-testid="scenario-withheld"`, `-settlement-cost`, `-recovery-cost` and `-total` moved from the `<dd>` to an inner `<span>` so the `empate` mark sits outside the amount. `tests/e2e/golden-path.spec.ts` uses only `scenario-lab`, `scenario-lab-toggle` and `scenario-lab-disclaimer`, which are unchanged.
4. CSS reads optional host tokens `--somi-rule`, `--somi-border`, `--somi-muted`, `--somi-paper`, `--somi-danger` (names from `swarm/brand/assets/somi/tokens/tokens.css`); every one falls back to a `currentColor` mix. If the shell defines `--somi-muted` for paper while the page is still dark, helper text contrast will drop. Orange was removed entirely: the badge is sentence case with a hairline border, the switch is an outlined track with a solid ink thumb when on, the disclaimer is a 2 px ink rule on a 4% ink wash, radii are 12 / 8 px. No red is used.
5. The rounding panel sits inside the existing `aria-live="polite"` results region, so slider moves that create or remove a tie will be announced. Not tested with a screen reader.
6. `scenario.rounding_tie` will keep warning in `static_fallback_check.py`. Options for its owner: reword the message to say the tie is disclosed in the UI, or downgrade it to info. Removing vector 4 would remove the only vector that distinguishes half-even from half-up and is not recommended.
7. `copy.ts` header says changes need legal-copy review. The new rounding strings make no legal claim (they deny one), but they have not been reviewed by a human.
