# Somi Fiscal — submission draft

> **Draft status.** Written 2026-11-30 from static inspection of the working tree while the UI was still being assembled. Everything under "Evidence" was re-hashed against the files named. Everything marked `[UNVERIFIED]` or `[PLACEHOLDER]` must be confirmed or filled by the operator before submitting. Product features are described from `contracts/release-contract.json` (`layer0_required`), not from a running deployment.

## One-liner

A zero-login simulator of Brazil's 2025→2033 indirect-tax transition (PIS/Cofins/ICMS/ISS/IPI → CBS/IBS/Imposto Seletivo) in which a deterministic law-as-code engine computes every amount, each row carries its legal citation and proof steps, and recorded language-model answers are shown next to the engine so you can see where the models go wrong.

**PT-BR:** A IA explica; quem calcula é o motor.

## Problem

Brazil's consumption-tax reform (EC 132/2023, LC 214/2025) replaces five taxes with CBS, IBS and Imposto Seletivo over a multi-year transition. For the same operation, the correct calculation differs by year: a test year in 2026, CBS in full with a symbolic IBS in 2027–2028, a step-down of the legacy taxes over 2029–2032, and the full dual VAT in 2033.

Two things make this hard for a finance team today:

1. **The answer depends on the date.** The rule set is bi-temporal, and a tool that knows only today's law gives wrong numbers for next year's invoice.
2. **General-purpose language models are asked these questions and answer confidently.** In our recorded pilot runs (see Evidence), closed-book models matched the engine exactly on roughly a quarter to a half of items, while reporting high confidence.

## Solution

Somi Fiscal is an evidence browser over a small, externally checked statutory core.

- **Time machine.** Pick one of five preset operations and move across 2025–2033. Each year shows the engine's amounts (legacy tax, CBS, IBS, IS, invoice total, net cash payable).
- **Proof and citation per row.** Each row carries the proof-DAG the engine produced: rule ID, legal citation, formula, inputs and output.
- **Coverage labels.** Each row says which part is checked against Receita Federal's calculator ("Conferido com Receita"), which part is our own model of the legacy taxes ("Modelo próprio"), and whether the rate is statutory or an official estimate ("Alíquota estatutária" / "Alíquota estimada").
- **Model-vs-engine duel (replay first).** Twelve recorded items show a model's closed-book answer, the same model's answer when given the statute text, and the engine's ground truth, with the error in reais. These are recordings of real runs, not live calls.
- **Human sign-off card and CSV export.** The output is meant to be reviewed and signed by an accountant, not acted on automatically.
- **Scenario Lab (hypothetical only; shown only if verification passes).** Cash-timing arithmetic for an explicitly hypothetical split-payment scenario. Split payment is provided for in LC 214/2025 arts. 31–35, but its rollout is gradual and depends on a joint act of the CGIBS and Receita Federal. The product does not present it as a rule in force.

`[UNVERIFIED]` At the time of drafting, `src/app/`, `src/components/` and most of `src/modules/` were empty. Confirm each bullet against the deployed build before submitting, and remove any that did not ship.

## Architecture

```
caiotheodoro/contabench @ 9a708df          (the only tax engine; Python, Decimal arithmetic)
        │  three source files vendored verbatim → engine/contabench_vendored/
        ▼
scripts/export_static_data.py              (runs the engine offline)
        ▼
public/data/*.json                         (generated, hashed in artifact-manifest.json)
        ▼
Next.js app (static artifacts are the production floor)
```

- **One engine.** All tax amounts come from `contabench`'s `rules/transition.py`. The browser does not recompute tax. `src/modules/scenario-lab/scenarioMath.ts` covers hypothetical cash-timing arithmetic only and is not a tax engine.
- **Static first.** The app reads pre-generated JSON, so it works with no API key, no model call and no backend.
- **Rates are data, not law.** Post-2026 reference rates enter through a named schedule (`mf_nota_tecnica_est_26_5`, label `official_baseline_est`, in `public/data/presets.json`). They are official estimates, not enacted rates.
- **Provenance.** `public/data/artifact-manifest.json` records a SHA-256 for each generated artifact and each vendored engine file.

Stack as declared in `package.json`: Next.js, React, TypeScript, Vitest, Playwright. `[PLACEHOLDER: hosting provider and deployment SHA]`

## Evidence

All numbers below are copied from the generated artifacts named, not measured by this draft. Hashes were recomputed on 2026-11-30 and matched.

### 1. Engine arithmetic checked against Receita Federal's calculator

Source: `public/data/evidence.json` → `rfb_receipt` (upstream `contabench/data/manifests/rfb_diff_fuzz_receipt.json`, sha256 `03c97650…b50adc`).

| Item | Value |
|---|---|
| Reference | `ReceitaFederal/calculadora-rtc-regime-regular` @ `f1eebd7c`, DB version V0073 |
| Mode | `live_rfb`, seed 11 |
| Vectors generated / compared | 10,000 / 9,897 |
| Fields compared | vBC, vIS, vCBS, vIBS, pRedAliq |
| Tolerance | R$ 0.00 |
| Discrepancies | 0 |
| Negative control (half-up rounding instead of half-even) | 11 discrepancies in 986 compared — the check can fail |

The receipt does **not** cover: legacy ICMS/ISS/PIS/COFINS/IPI, ISS situs and withholding, credit appropriation, Simples Nacional DAS, or whether post-2026 reference rates are correct.

### 2. Model-vs-engine pilot runs

Source: `public/data/eval-scorecard.json` (sha256 `ac719566…a54ab`), status `pilot_dev_val_only_not_test_frozen`. 16 rows, 110 items each, three models. Each row's upstream summary file hash was recomputed and matched.

These are pipeline-shakedown runs on development and calibration splits. They are **not** confirmatory benchmark results, and the test split is not used.

| Model | Closed book: exact match | With statute text: exact match | Rows |
|---|---|---|---|
| `opencode-go/deepseek-v4.1-flash` | 0.4727–0.5182 | 0.8818–0.9091 | 6 + 6 (dev and val_cal; seeds 0–2; prompt variants 0–2) |
| `opencode-go/qwen3.8-flash` | 0.3455 | 0.7364 | 1 + 1 (val_cal) |
| `opencode-go/glm-5.3-flash` | 0.2455 | 0.5545 | 1 + 1 (val_cal) |

Notes that belong next to this table:

- Under strict parsing, unparseable output counts as wrong. The GLM rows include 51 (closed book) and 26 (with statute) unparseable answers out of 110, so those scores partly reflect output format, not tax reasoning.
- Even with the statute text supplied, no model reached the engine. The best row is 0.9091 exact match.
- Each row is a single run of 110 items. The artifact carries per-row confidence intervals for expected fiscal loss; quote those rather than point estimates if loss figures are used.

### 3. Floor baselines

Source: `public/data/evidence.json` → `baseline_measurement_card` (upstream `contabench/MEASUREMENT_CARD.json`, sha256 `82e71949…ba205`; dev split, seed 42, 850 items, 50 trajectories).

A `stale_law` baseline (apply pre-reform law to every date) reaches 0.5282 exact accuracy. That is in the same range as the closed-book model rows above, which is the point of the product: without the dated rule, a model does about as well as ignoring the reform. This comparison is across different item sets (850 vs 110) and is illustrative only.

### 4. Artifact and engine hashes

Recomputed from the working tree; all match `public/data/artifact-manifest.json`.

| File | sha256 |
|---|---|
| `public/data/presets.json` | `3fafe4eb28c22536257db71fa4180d5c1c0f55cc0a45cd027ddb9f1da521756a` |
| `public/data/evidence.json` | `870872834a241eb9966548ef4688920a158609f7c8b7e3f4d44b24318a1b0c64` |
| `public/data/eval-scorecard.json` | `ac719566263bd12015f6cd75be674462c59bee22833a5b52b8214e56b83a54ab` |
| `public/data/duel-replay.json` | `ac18257dc5fdc98dbbb5a19bbb0fd7ad271ded6770708f2dd7d1f3fd922a6e3e` |
| `public/data/scenario-vectors.json` | `b6c820e9139fbc1dd11ef99b229cea90e837e43ad64ec9e6cb5209658cf71e97` |
| `public/data/artifact-manifest.json` | `a795efbfe713e55187ddd8cb77b7c549792b02170eb05c89a2b8fe365b5ebcf7` |
| `engine/contabench_vendored/rules/transition.py` | `bd5fdb93aeaa8925d2014884ed7e424ac5eb988ee950a07684b73cfa9579aba0` |
| `engine/contabench_vendored/rules/registry.py` | `1f5bc00597b33592cdf9444106443474e76d61acd33cb05136cf2d40e247d1ec` |
| `engine/contabench_vendored/schema.py` | `5ab394d0354a6927c5d3401ebbe6fbf029acb00d9212ccea64c2de4f5af305e7` |

The three vendored files are byte-identical to their sources in `contabench` at commit `9a708df74f5916ffdaad70efc75fec8c1f17c503`.

`artifact-manifest.json` changes whenever any artifact is regenerated; re-hash this table at freeze.

## Limitations

- **Not tax advice.** Output is a simulation for review by a qualified accountant.
- **What "checked against Receita" covers.** Only CBS/IBS/IS arithmetic on the five fields listed above. Legacy-tax amounts (ICMS, ISS, PIS/Cofins, IPI) are our own model and have no external receipt.
- **Future rates are estimates.** Post-2026 CBS and IBS reference rates come from an official estimate schedule and will change when the Senate fixes them. Amounts for 2027–2033 move with them.
- **Five presets, not arbitrary operations.** Furniture manufacturing B2B, sugary beverage (Imposto Seletivo), technology service (ISS), reduced-rate essential goods (60% reduction), and direct export.
- **Not modelled:** ISS situs and withholding, credit appropriation, Simples Nacional DAS.
- **Split payment is hypothetical here.** The Scenario Lab does cash-timing arithmetic on user-chosen assumptions. It makes no claim about when or how split payment applies to any payment method.
- **Model evidence is a pilot.** Three models, 110 items per row, development and calibration splits only. The duel shows recorded runs for one model (`opencode-go/deepseek-v4.1-flash`, 12 items), not live inference.
- **No penalty-exposure figures.** The product does not convert errors into fines per invoice.
- **Engine source is private by default.** Only three engine files are vendored. A judge can check the hashes and the Receita receipt summary, but cannot rerun the differential fuzz without access to `contabench`.

## Track fit

`[PLACEHOLDER: hackathon name and track list — not present anywhere in the repository; do not guess.]`

Angles the operator can map to whichever tracks exist:

- **Fintech / regtech / public-interest:** a dated, cited, externally checked calculation for a reform that affects every Brazilian company issuing invoices.
- **AI reliability / evaluation:** recorded model answers shown against a deterministic oracle, with floor baselines and unflattering rows kept in.
- **Developer tooling / open source:** Apache-2.0 repository with a hashed provenance chain from engine commit to displayed number.

## Three-minute demo path

1. Open the production URL with no login. Choose "Indústria de móveis — venda B2B".
2. Step from 2025 to 2033 and watch the composition change at 2026, 2027, 2029 and 2033.
3. Open one row's proof panel: rule ID, citation, formula, inputs, output, coverage label.
4. Open the duel: closed-book answer, with-statute answer, engine answer, error in reais.
5. Open the evidence page: Receita receipt counts and the negative control.
6. Export CSV; show the sign-off card.

`[UNVERIFIED]` Rehearse against the deployed build; drop any step that did not ship.

## Links

| Item | Value |
|---|---|
| Production URL | `[PLACEHOLDER]` |
| Repository | https://github.com/caiotheodoro/somi-fiscal |
| Deployment commit SHA | `[PLACEHOLDER]` |
| Demo video | `[PLACEHOLDER]` (`docs/video/` is empty) |
| Engine source | `caiotheodoro/contabench` @ `9a708df` (private by default; see `PROVENANCE.md`) |
| Receita Federal reference | https://github.com/ReceitaFederal/calculadora-rtc-regime-regular @ `f1eebd7ce3157423b1a6aaca7dc1d6c3395452c4` |
| License | Apache-2.0 (`LICENSE`) |
| Provenance | `PROVENANCE.md`, `engine/VENDORED_PROVENANCE.json`, `public/data/artifact-manifest.json` |
| Team / contact | `[PLACEHOLDER]` |

## Before submitting

- [ ] Fill every `[PLACEHOLDER]`; resolve every `[UNVERIFIED]`.
- [ ] Confirm repository visibility and that the URL above resolves publicly.
- [ ] Re-hash `public/data/*.json` and update the hash table if any artifact was regenerated.
- [ ] Remove feature bullets for anything hidden or cut (Scenario Lab, NF-e upload, live duel).
- [ ] Check the event's rules on pre-existing code: the engine predates this repository and `PROVENANCE.md` says so; the submission should too.
- [ ] `PROVENANCE.md` still says "must be updated … before freeze".
- [ ] Have the legal reviewer read the Problem and Limitations sections against `docs/legal-review.md` once it exists.
