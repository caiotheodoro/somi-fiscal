# Scenario Lab cash-timing cross-check

Scope: **hypothetical cash-timing arithmetic only.** Not statutory tax calculation, not a claim that split
payment is in force, not a second tax engine (contabench stays the only one). The oracle lives in a test file.

**Verdict: FAIL (gate not met).** The frozen vectors are internally correct, but production
`calculateScenario` disagrees with them on 1 of 5 vectors, and with exact arithmetic on about 1% of ordinary inputs.

## What was compared

| | Implementation | Arithmetic | sha256 |
|---|---|---|---|
| A | `scripts/export_static_data.py` L340-380, seen via `public/data/scenario-vectors.json` | Python `Decimal`, `quantize(Decimal("0.01"))`, default context = ROUND_HALF_EVEN | script `b7de0f22…21dcf3`; vectors `b6c820e9139fbc1dd11ef99b229cea90e837e43ad64ec9e6cb5209658cf71e97` (equals `artifact-manifest.json` entry) |
| B | oracle in `tests/unit/scenarioMath.test.ts` | exact BigInt rationals parsed from the decimal strings | `3c27f8a1…87eb96` at time of measurement |
| C | `src/modules/scenario-lab/scenarioMath.ts` L3-17 | IEEE-754 doubles, `Math.round((n + Number.EPSILON) * 100) / 100` | `589c2bf838350698125047b636484b240f7052c585437fa129520e2f86108352` |

Formula, as written in A and reimplemented in B:

    withheld   = round(tax_due * withholding_pct)
    settlement = round(withheld * daily_rate * settlement_lag_days)      # uses rounded withheld
    recovery   = round(withheld * daily_rate * credit_recovery_lag_days)
    total      = settlement + recovery                                   # not re-rounded

## Measurements

Command: `npx --no-install vitest run tests/unit/scenarioMath.test.ts` (vitest 2.1.9, node v22.12.0).
Result: **18 tests, 15 pass, 3 fail.** All 3 failures are in the production (C) block.

| Check | Result |
|---|---|
| Vectors file sha256 equals manifest entry | pass |
| Shape, unique ids, hypothetical-only warning text | pass |
| B reproduces A, all fields, 5/5 vectors, half-even | pass |
| total = settlement + recovery in centavos, 5/5 | pass |
| 0% and 100% withholding identities | pass |
| Rounding discrimination (see below) | pass |
| C reproduces A, 5 vectors | **4/5; `scenario-vector-4` fails** |
| C vs B, seeded sweep of 5000 two-decimal inputs (mulberry32 seed 20250116) | **47 diverge (0.94%)** |
| C vs B, 1000 constructed ties (odd centavos 0.01..19.99 x 0.50) | **501 diverge** |

### The failing vector

`scenario-vector-4`: 77.77 x 0.50 = 38.885 exactly, a half-centavo tie.
A and B give `withheld_brl = 38.88` (half-even). C gives `38.89`. The other three fields agree (0.02 / 0.04 / 0.06).

### Production rounding is not a consistent rule

C is not simply "half-up instead of half-even". On the 1000 constructed ties it rounds 947 up and 53 down
(for example 4.27 x 0.5 -> 2.13, 8.03 x 0.5 -> 4.01, 19.99 x 0.5 -> 9.99), depending on binary representation.
In the sweep it errs in both directions and on non-tie-looking inputs too:

- 85594.90 x 0.95: exact 81315.155, half-even 81315.16, C gives 81315.15
- 34144.90 x 0.85: exact 29023.165, half-even 29023.16, C gives 29023.17
- 56484.54 x 0.21, 120 days: recovery exact 711.705, half-even 711.70, C gives 711.71 (total off by 0.01 too)

All observed divergences are one centavo per field. None larger was seen; that is an observation over these
6005 inputs, not a proven bound.

### What the vectors do not cover

- Only one tie exists in the five vectors (`scenario-vector-4:withheld_brl`). It rules out half-up, floor and
  ceil, but **cannot distinguish half-even from half-down**. Half-even is established from the generator
  source, not from the artifact. A vector such as 0.03 x 0.50 (0.015 -> 0.02 half-even, 0.01 half-down) would close this.
- No vector has a tie in a cost field, and `daily_carrying_cost_rate` is always 0.0005.
- B agrees with A on the 5 vectors only. B was not run against Python `Decimal` on the sweep inputs.

## Suggested fix (not applied; `src/modules/scenario-lab/**` is another lane's)

Either side can move; the two must agree. Lowest-risk option is integer-centavo half-even in C:

```ts
const divHalfEven = (n: number, d: number) => {
  const q = Math.floor(n / d);
  const r = n - q * d;
  return 2 * r > d || (2 * r === d && q % 2 === 1) ? q + 1 : q;
};
// taxC = Math.round(tax * 100); pct = Math.round(pct * 1e4); rate = Math.round(rate * 1e6)
// withheldC = divHalfEven(taxC * pct, 1e4); costC = divHalfEven(withheldC * rate * days, 1e6); total = s + r
```

Measured outside the repo (`/tmp/scen/cand.js`, throwaway): this candidate matched Python `Decimal` running
the generator's formula on 6000/6000 inputs (the same 5000-input sweep plus the 1000 ties). It assumes at most
2 decimals of BRL, 4 of percentage, 6 of daily rate, and products below 2^53; inputs outside that were not tested.

The alternative is `rounding=ROUND_HALF_UP` in the generator, which changes the vectors hash and the manifest,
and still leaves C wrong on the 53 float-noise ties and on sweep cases like 85594.90 x 0.95.

## Not verified

- UI wiring: `scenarioModel.ts` (`clampControls`, `toScenarioInput`, `evaluateScenario`) was not tested here.
- Whether 0.0005/day is a sensible carrying cost. It is an assumption of the scenario, with no legal source.
- Negative or non-finite inputs. The oracle rejects them; production behaviour is untested.
