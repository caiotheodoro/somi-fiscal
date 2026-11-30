# Provenance

## Origin

Somi Fiscal is a post-event-origin Hack Brasil 2026 submission created in public repository `caiotheodoro/somi-fiscal` on 2026-11-30, powered by the deterministic tax engine `caiotheodoro/contabench` (created 2026-11-25, 21 days after Hack Brasil's 2026-11-04 21:00 BRT opening).

## Engine and evidence provenance

The tax engine source of truth is `caiotheodoro/contabench`. This submission vendors the narrow deterministic transition-engine source files (`engine/contabench_vendored/`), generated static artifacts, prompt-reproduction materials (`public/data/prompt-materials.json`), scorecard summaries, receipts, and provenance metadata needed to run and audit the product.

Both repositories are controlled by the same author. Redistribution of the three vendored engine files in `engine/contabench_vendored/`, `public/data/prompt-materials.json`, and the Somi vector marks in `public/brand/` and `src/brand/somi/logo.tsx` is expressly granted under this repository's Apache-2.0 licence (`LICENSE`).

## Data policy

Synthetic data only. No client invoices, real taxpayer CNPJs/CPFs, private tax data, or private runtime dependencies.

## Claim policy

Numbers shown in the product or documentation come from generated files in `public/data/` or committed evidence artifacts, enforced automatically by `scripts/compliance/check_numbers.py` and `scripts/compliance/check_forbidden_claims.py`.

<!-- BEGIN GENERATED: scripts/compliance/gen_provenance.py — do not edit by hand -->
## Generated evidence inventory

Submission licence: Apache-2.0 (`LICENSE`).

### Engine (single source of truth)

- Repository: `caiotheodoro/contabench`
- Commit: `9a708df74f5916ffdaad70efc75fec8c1f17c503`
- Entry point: `src/contabench/rules/transition.py`
- Inventory file: `engine/VENDORED_PROVENANCE.json`

| Upstream source | Vendored copy | sha256 (recomputed) | matches record |
|---|---|---|---|
| `src/contabench/schema.py` | `engine/contabench_vendored/schema.py` | `5ab394d0354a6927c5d3401ebbe6fbf029acb00d9212ccea64c2de4f5af305e7` | yes |
| `src/contabench/rules/registry.py` | `engine/contabench_vendored/rules/registry.py` | `1f5bc00597b33592cdf9444106443474e76d61acd33cb05136cf2d40e247d1ec` | yes |
| `src/contabench/rules/transition.py` | `engine/contabench_vendored/rules/transition.py` | `bd5fdb93aeaa8925d2014884ed7e424ac5eb988ee950a07684b73cfa9579aba0` | yes |

### Generated artifacts (`public/data/artifact-manifest.json`)

| Artifact | sha256 (recomputed) | matches manifest |
|---|---|---|
| `public/data/duel-replay.json` | `b342e37acffa732449b77cef9b5a68ac6f8d4542cf272efbee1fa28f5abb82a8` | yes |
| `public/data/eval-scorecard.json` | `de4262c00006c26c942d7f9283cb823f4ac99197c8a57bb4f5e03ccece89c38e` | yes |
| `public/data/evidence.json` | `a7e1240eb52ec13217c9e9f907f96bb0c754978f61509d795005c6f3be5ef79e` | yes |
| `public/data/presets.json` | `82d9d7c6c24a902ed89188fcd5825bc989dd2ee2700efe24bc62d5bc9958fc15` | yes |
| `public/data/scenario-vectors.json` | `b6c820e9139fbc1dd11ef99b229cea90e837e43ad64ec9e6cb5209658cf71e97` | yes |
| `public/data/prompt-materials.json` | `64dba5c283f201d80b24598ad648bcd718ee2263075a249a82c942d6d71faee8` | yes |

### Receita Federal differential receipt

- Calculator: `ReceitaFederal/calculadora-rtc-regime-regular` (MIT licence, per upstream `contabench/DATA_SOURCES.md`; not vendored here), commit `f1eebd7ce3157423b1a6aaca7dc1d6c3395452c4`, database `V0073`
- Receipt: `contabench/data/manifests/rfb_diff_fuzz_receipt.json` sha256 `03c97650333e5f53286f9cb25f922376cdd321af258a8bae17ec7aef55b50adc`
- Mode `live_rfb`, seed 11: 9897 of 10000 vectors compared, 0 discrepancies at tolerance R$ 0.00
- Fields compared: `vBC`, `vIS`, `vCBS`, `vIBS`, `pRedAliq`
- Not covered by the receipt: legacy ICMS/ISS/PIS/COFINS/IPI; Simples Nacional DAS (LC 123 progressive formula, Fator R, sublimite); credit appropriation (arts. 47, 57); art. 348 cash waiver; ISS situs and withholding; post-2026 reference-rate correctness
- Negative control (published CBS/IBS/IS values rounded half-up instead of half-even): 11 discrepancies on 986 compared vectors

### Baseline measurement card

- `contabench/MEASUREMENT_CARD.json` sha256 `82e719491501d19f531c8a07c5be8e091c36c10cfdcd5bff543cad1b57fba205` — split `dev`, seed 42, 850 items

Verify: `python3 scripts/compliance/run_all.py` (recomputes every hash above; with a contabench checkout it also checks the vendored files and receipts against the pinned commit).
<!-- END GENERATED -->
