# Provenance

## Origin

Somi Fiscal is a post-event-origin hackathon submission created in public repository `caiotheodoro/somi-fiscal` on 2026-11-30.

## Engine and evidence provenance

The tax engine source of truth is `caiotheodoro/contabench`. This submission vendors only the narrow deterministic transition-engine source files, generated static artifacts, scorecard summaries, receipts, and provenance metadata needed to run and audit the product. The full benchmark harness, contamination-sensitive benchmark development data, and unrelated research infrastructure remain outside this submission unless the operator chooses to make `contabench` public.

The upstream engine repository is controlled by the same author as this submission. Redistribution of the three vendored engine files in `engine/contabench_vendored/` is expressly permitted under this repository's Apache-2.0 licence by the repository owner; this grant is necessary because the pinned upstream commit does not itself contain a LICENSE file.

## Data policy

Synthetic data only. No client invoices, private tax data, or private runtime dependencies. Avenza/Somi family brand marks are present only because the owner explicitly directed the 2026-11-30 rebrand; no unrelated private Avenza material is shipped.

## Claim policy

Numbers shown in the product or documentation must come from generated files in `public/data/` or committed evidence artifacts. Handwritten numbers are defects unless they are statutory rates/dates directly quoted with a legal citation.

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
| `public/data/duel-replay.json` | `ac18257dc5fdc98dbbb5a19bbb0fd7ad271ded6770708f2dd7d1f3fd922a6e3e` | yes |
| `public/data/eval-scorecard.json` | `ac719566263bd12015f6cd75be674462c59bee22833a5b52b8214e56b83a54ab` | yes |
| `public/data/evidence.json` | `a7e1240eb52ec13217c9e9f907f96bb0c754978f61509d795005c6f3be5ef79e` | yes |
| `public/data/presets.json` | `82d9d7c6c24a902ed89188fcd5825bc989dd2ee2700efe24bc62d5bc9958fc15` | yes |
| `public/data/scenario-vectors.json` | `b6c820e9139fbc1dd11ef99b229cea90e837e43ad64ec9e6cb5209658cf71e97` | yes |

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
