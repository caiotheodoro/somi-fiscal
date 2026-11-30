# scenario-independent-check

Lane: implementation. Files written: `tests/unit/scenarioMath.test.ts`, `validation/scenario-crosscheck.md`, this page.
No other file touched. No commits, no installs.

## Verified facts

1. `public/data/scenario-vectors.json` sha256 `b6c820e9…cf71e97` equals its `artifact-manifest.json` entry.
2. An independent exact-rational oracle reproduces all 5 vectors, every field, under ROUND_HALF_EVEN.
3. Production `src/modules/scenario-lab/scenarioMath.ts` (sha256 `589c2bf8…108352`) returns 38.89 for
   `scenario-vector-4.withheld_brl`; the artifact says 38.88.
4. Production diverges from exact half-even on 47/5000 seeded two-decimal inputs and 501/1000 constructed ties,
   always by one centavo in the cases seen, in both directions.
5. `npx --no-install vitest run tests/unit/scenarioMath.test.ts`: 18 tests, 15 pass, 3 fail (all three are the
   production comparisons). The file adds no `tsc --noEmit` errors.

## Conjectures

- One centavo is the maximum per-field error of the float implementation in the UI input range. Observed, not proven.
- The integer-centavo half-even candidate in the cross-check doc is a sufficient fix: 6000/6000 against Python
  `Decimal` in a throwaway script, not run through this test file because the production file is not mine.

## Dead ends

- Deciding half-even vs half-down from the artifact alone: impossible, the single tie lands on the same value.
- Running oracle B against Python `Decimal` on the sweep: not done; B-vs-A evidence is the 5 vectors only.

## Integration risks

- **`npm test` and `npm run validate` are red until production rounding is fixed** (or the generator is changed
  and vectors regenerated). The tests were left strict on purpose: SHARPENED-BRIEF item 5 promotes Scenario Lab
  only if the independent cross-check passes, and it does not.
- The test imports `calculateScenario` by relative path with the current `ScenarioInput` field names from
  `src/lib/types.ts` L143-156. A signature change in the scenario lane breaks the adapter (`production()`), not the oracle.
- The integrity test reads the hash from `artifact-manifest.json`, so regenerating artifacts does not break it,
  but the rounding-discrimination test pins `scenario-vector-4` as the only tie; adding tie vectors needs that
  assertion updated.
- `tsc --noEmit` currently fails for unrelated reasons (`src/modules/proof-dag/index.ts`,
  `src/modules/scenario-lab/index.ts` reference components not yet on disk at the time of the run).

## Detail

Full tables, examples and the suggested fix: `validation/scenario-crosscheck.md`.
