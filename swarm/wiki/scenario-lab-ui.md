# scenario-lab-ui

Lane: implementation · ownership `src/modules/scenario-lab/**` · status: **implemented, unit-verified, not yet mounted in the app shell**.

## What was built

| File | sha256 | Role |
|---|---|---|
| `src/modules/scenario-lab/ScenarioLab.tsx` | `d1296d39cd24587ee69ce088151219048a29c419acc703fab674a457d560398f` | Client component (default export). Off by default. |
| `src/modules/scenario-lab/ScenarioLab.module.css` | `031356d4a8238caa706715fc653c5ffabb5e263dce9555bdc26d526cb5162053` | Self-contained CSS module; optional host tokens `--somi-border/-muted/-warn/-accent/-danger`, all with fallbacks. |
| `src/modules/scenario-lab/copy.ts` | `02ce7e20e51ddf0e70c44d2dd610b8d01cb17f9f23e22c0089f2c51893c74c1b` | Exact disclaimer and label copy (pt-BR + en). |
| `src/modules/scenario-lab/scenarioModel.ts` | `18b85762d7f85b53740acdfe13d4a8b2b4d5f35a3fe1167e7a0351c06231b89e` | Defaults, bounds, clamp, pt-BR amount parser, `evaluateScenario`. No arithmetic of its own. |
| `src/modules/scenario-lab/index.ts` | `c956f4bd9e1a5c60f070d108450b156901544dd4de7698e21df4bf12569a1980` | Barrel. |
| `src/modules/scenario-lab/scenarioLab.test.ts` | `ba8ea8bc3fa6c3dc3f525eca1b4e9bbb702d6d671ec581c06d65b503f9e234b2` | 9 vitest cases. |
| `src/modules/scenario-lab/scenarioMath.ts` | `bd0c0449a9194c27e105369d5bdc5b1825f92ef0719c533d95c01eab66429cce` (was `589c2bf838350698125047b636484b240f7052c585437fa129520e2f86108352`) | **Changed** — see "Rounding fix". |

Integration (one line, for the shell owner):

```tsx
import { ScenarioLab } from "@/modules/scenario-lab";
<ScenarioLab taxDueBrl={amountFromEngineRow} baseSourceLabel="CBS + IBS destacados · 2029" />
```

Props: `taxDueBrl?: number | string | null` (engine decimal string accepted; omitted → user types an
illustrative amount, labelled as such), `baseSourceLabel?`, `defaultEnabled?` (default `false`),
`onChange?({enabled, baseBrl, controls, result})`, `className?`. E2E hooks: `data-testid`
`scenario-lab`, `scenario-lab-toggle`, `scenario-lab-disclaimer`, `scenario-lab-results`,
`scenario-withheld`, `scenario-settlement-cost`, `scenario-recovery-cost`, `scenario-total`;
`data-scenario-enabled="true|false"` on the root.

Behaviour:
- **Off by default.** While off, the markup contains the disclaimer and a switch only: no sliders, no
  results, no `R$` anywhere (asserted). `evaluateScenario(false, …)` returns `null`.
- On: four sliders — withholding 0–100% (step 1%), settlement lag 0–60 days, credit recovery lag
  0–180 days, daily carrying rate 0–0,20% (step 0,01%) — plus reset. Starting positions
  (20%, 5 d, 30 d, 0,05%/day) are illustrative, equal to `scenario-vector-0`; they are not estimates.
- Results: withheld amount, settlement timing cost, recovery timing cost, total (+ share of base),
  each labelled hypothetical, plus a "Como é calculado" disclosure with the four formulas.
- The component never derives the base amount and applies no rate or tax rule. It does not import
  `@/lib/data` at runtime (type-only import of `@/lib/types`), so it adds no JSON to the bundle.

## Exact disclaimer copy (`copy.ts`, rendered verbatim, always visible on or off)

pt-BR (`SCENARIO_DISCLAIMER_PT`):
> Cenário hipotético. Este laboratório simula apenas o efeito de prazo no caixa (custo de carregamento) a partir de parâmetros que você escolhe: percentual retido, prazo de liquidação e prazo de recuperação de crédito. Não calcula imposto devido, não altera os valores do motor fiscal e não afirma que o split payment esteja em vigor para qualquer operação, data ou meio de pagamento. Não é orientação fiscal, contábil ou jurídica.

en (`SCENARIO_DISCLAIMER_EN`):
> Hypothetical scenario. This lab simulates cash timing only (carrying cost) from parameters you choose: withholding percentage, settlement lag and credit recovery lag. It does not compute legal tax owed, does not change the tax engine's figures, and does not state that split payment is in force for any transaction, date or payment method. It is not tax, accounting or legal advice.

Short (`SCENARIO_SHORT_DISCLAIMER_PT` / `_EN`): "Hipotético — efeito de prazo no caixa, não imposto devido." / "Hypothetical — cash timing, not legal tax owed."

Result caption (`SCENARIO_RESULT_CAPTION_PT`): "Custo de prazo hipotético. Não é tributo, multa, juros legais nem valor a recolher; o imposto apurado pelo motor fiscal permanece o mesmo."

Rate note (`SCENARIO_RATE_NOTE_PT`): "Taxa de carregamento é uma premissa sua (custo de capital por dia), não uma taxa legal ou oficial."

## Rounding fix in `scenarioMath.ts` (inside this lane's ownership)

The shipped float implementation (`589c2bf8…86108352`) disagreed with the committed reference vectors
`public/data/scenario-vectors.json` (sha256 `b6c820e9139fbc1dd11ef99b229cea90e837e43ad64ec9e6cb5209658cf71e97`):
`scenario-vector-4`, 77.77 × 0.50 = 38.885 → reference `38.88` (Python `Decimal.quantize`, half-even,
`scripts/export_static_data.py` L340–372), old code `38.89`. `validation/scenario-crosscheck.md`
(another lane) measured the same and recommended integer half-even arithmetic. I replaced the body
with exact BigInt arithmetic, ROUND_HALF_EVEN; signature and types are unchanged. New behaviour to
know: inputs are quantised (amount to centavo, share to 1e-6, daily rate to 1e-8, whole days) and
negative/non-finite inputs throw `RangeError` (the UI guards these and shows zeros instead).

## Measurements (this VM, vitest 2.1.9)

- `npx --no-install vitest run src/modules/scenario-lab tests/unit/scenarioMath.test.ts` → **27/27 pass**
  (9 mine + 18 in the validation lane's `tests/unit/scenarioMath.test.ts`). Before the fix that
  external file had 3 failures (vector 4, 5000-input seeded sweep, 1000 constructed ties); after it, 0.
- `npx --no-install tsc --noEmit --incremental false` → **0 errors in `src/modules/scenario-lab`**.
  The project as a whole does not typecheck yet for reasons in other lanes
  (`src/app/page.tsx` missing `@/components/core/ProductApp`, `src/modules/proof-dag/index.ts`
  missing `./ProofDagExplorer`, `tests/e2e/chaos.spec.ts` type errors) — observed at ~07:03, may have moved.
- My tests cover: default-off markup, all 5 committed vectors through the UI path, delegation to
  `calculateScenario`, clamping, amount parsing, opt-in markup showing vector-0 values
  (R$ 200,00 / 0,50 / 3,00 / 3,50), required disclaimer phrases, and a banned-phrase scan of all copy
  (75%, countdown, Jan 1, intercept, Pix, boleto, cartão, penalty, "alíquota de").
- Visual: static markup + CSS rendered in headless Chrome at 900 px and 375 px, light and dark
  backgrounds; layout is two-column on desktop, single column on mobile, no overflow seen.
  Screenshots were scratch files in `/tmp/sl` (not committed).

## Not verified

- **Interactive behaviour in a real browser** (clicking the switch, dragging sliders, `onChange`).
  Only server-rendered markup for both states was tested; there is no jsdom/testing-library and no app shell to mount in.
- **`next build`** with this module — not run (shared state; shell incomplete).
- **Legal review of the copy.** Wording was written to the stated boundaries but has not been through `docs/legal-review.md`.
- Dark-theme contrast of the amber badge (`#b45309`) is on the low side; hosts can set `--somi-warn`.

## Integration risks

1. **Which amount to pass as `taxDueBrl` is a product/legal call, not made here.** The component
   accepts whatever the host passes and labels it via `baseSourceLabel`. A plausible choice is
   `cbs_highlighted_brl + ibs_highlighted_brl` from a preset row; passing `legacy_tax_brl` or a 2025
   row would imply withholding on taxes the scenario does not concern. For rows where the base is 0
   the lab shows zeros and says so.
2. `ScenarioLab.tsx` carries `/** @jsxRuntime automatic */` + `@jsxImportSource react` pragmas so
   it renders under vitest (no repo vitest config; tsconfig `jsx: preserve`). Harmless under Next;
   remove if a root vitest config sets the automatic runtime.
3. `validation/scenario-crosscheck.md` still cites the old `scenarioMath.ts` hash `589c2bf8…` and
   reports divergence; that document is now stale and its owner should re-measure.
4. `scenarioLab.test.ts` lives inside the module and reads `public/data/scenario-vectors.json` via
   `process.cwd()`; it must be run from the repo root.
5. Layer-1 gate: per `contracts/release-contract.json` this feature stays hidden unless independent
   verification passes. Arithmetic cross-check now passes; legal copy review is outstanding.

## Dead ends

- Rendering the component under vitest without the JSX pragma: `ReferenceError: React is not defined`.
- Keeping the float `scenarioMath.ts`: cannot match the half-even reference on ties.

## Conjectures

- Simple (non-compounded) daily carrying cost is adequate for a judge-facing illustration; nobody has validated that modelling choice with a finance reviewer.
