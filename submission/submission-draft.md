# Somi Fiscal — hackathon submission

## Links

| Item | Value |
|---|---|
| Production URL | https://somi-fiscal.vercel.app |
| Repository | https://github.com/caiotheodoro/somi-fiscal |
| License | Apache-2.0 |
| Engine reference | `caiotheodoro/contabench` @ `9a708df74f5916ffdaad70efc75fec8c1f17c503` (private upstream; three files vendored as audit reference) |
| Receita reference | https://github.com/ReceitaFederal/calculadora-rtc-regime-regular @ `f1eebd7ce3157423b1a6aaca7dc1d6c3395452c4` |
| Provenance | `PROVENANCE.md`, `engine/VENDORED_PROVENANCE.json`, `public/data/artifact-manifest.json` |

## One-liner

A zero-login simulator of Brazil's 2025→2033 indirect-tax transition in which a deterministic law-as-code engine computes every amount, each row carries proof steps and coverage labels, and recorded language-model answers are shown against the engine without pretending to be live or confirmatory benchmark evidence.

**PT-BR:** Quem calcula é o motor; o modelo é só comparado com ele.

## Problem

Brazil's consumption-tax reform (EC 132/2023, LC 214/2025) replaces PIS/Cofins, ICMS, ISS and part of IPI's role with CBS, IBS and Imposto Seletivo over a multi-year transition. The answer depends on the transaction date: 2026 is a test year, 2027 starts CBS and Imposto Seletivo, 2029–2032 step down legacy taxes, and 2033 completes the transition.

General-purpose language models answer tax questions confidently, but the relevant law is date-sensitive and exact centavo arithmetic matters. A hallucinated rate or wrong date is not a small mistake; it changes the invoice.

## Solution

Somi Fiscal is an evidence browser over a small deterministic statutory core:

1. **Time machine:** choose one of five synthetic preset operations and move across 2025–2033.
2. **Proof per row:** rule identifier, legal citation, formula, inputs and output are displayed where the engine produced them.
3. **Coverage labels:** the UI distinguishes arithmetic compared with Receita Federal's calculator, the project's own legacy-tax model, estimated rates, hypothetical assumptions and out-of-scope rows.
4. **Recorded model-vs-engine replay:** twelve real recorded examples compare closed-book and statute-conditioned model answers with the deterministic engine reference. No live model call is required or implied.
5. **Hypothetical Scenario Lab:** split-payment cash timing can be explored only as an explicit user-chosen scenario. LC 214/2025 arts. 31–35 provide for split payment, but implementation is gradual and depends on a joint CGIBS/Receita act.
6. **Human review and export:** CSV export and sign-off framing make clear that a qualified professional must review any real decision.

## Architecture

```text
caiotheodoro/contabench @ 9a708df74f5916ffdaad70efc75fec8c1f17c503
        │  three source files vendored verbatim → engine/contabench_vendored/
        ▼
scripts/export_static_data.py
        ▼
public/data/*.json  (hashed in artifact-manifest.json)
        ▼
Next.js static export → Vercel production alias
```

`contabench` is the only tax engine. The browser does not recompute statutory tax. Scenario Lab arithmetic is explicitly cash-timing arithmetic, not tax law and not a second tax engine.

## Evidence

### Receita differential fuzz receipt

Source: `public/data/evidence.json`, upstream receipt hash `03c97650333e5f53286f9cb25f922376cdd321af258a8bae17ec7aef55b50adc`.

| Item | Value |
|---|---:|
| Vectors generated | 10,000 |
| Vectors compared | 9,897 |
| RFB input-rule rejections | 103 |
| Compared fields | `vBC`, `vIS`, `vCBS`, `vIBS`, `pRedAliq` |
| Tolerance | R$ 0.00 |
| Discrepancies | 0 |
| Negative control | 11 discrepancies in 986 compared cases |

The receipt validates arithmetic given the rates supplied to both calculators. It does **not** validate future rates as law, legacy ICMS/ISS/PIS/Cofins/IPI, credit appropriation, Simples Nacional, ISS situs/withholding, export treatment or the art. 348 cash waiver.

### Model evidence

Source: `public/data/eval-scorecard.json`, status `pilot_dev_val_only_not_test_frozen`.

Sixteen pilot rows cover three models, 110 items per row, development/calibration splits only. They are pipeline-shakedown evidence, not a frozen benchmark. Example ranges copied from the artifact:

| Model | Closed-book exact rows | With-statute exact rows |
|---|---:|---:|
| `opencode-go/deepseek-v4.1-flash` | 0.4727–0.5182 | 0.8818–0.9091 |
| `opencode-go/qwen3.8-flash` | 0.3455 | 0.7364 |
| `opencode-go/glm-5.3-flash` | 0.2455 | 0.5545 |

Unparseable output counts as wrong; some GLM rows contain many unparseable answers, so those rows partly measure output format as well as tax reasoning. The test split was not tuned on or reported as confirmatory evidence.

### Product verification

- `npm run validate`: typecheck, 559 unit tests, compliance gates, static fallback checks and static production build.
- End-to-end production-floor run: 32 passed, 3 skipped because unfinished NF-e upload is intentionally hidden.
- Static fallback checks: 14 pass, 2 warnings (one deliberate half-even/half-up rounding tie warning; one test-file false-positive network scan warning), 0 failures.
- Release compliance: 0 errors; warnings remain primarily in research/video/test documents and are not shipped UI claims.
- Public production alias returns HTTP 200 with no login.

## Artifact freeze hashes

Current generated artifact hashes from `public/data/artifact-manifest.json`:

| File | SHA-256 |
|---|---|
| `presets.json` | `82d9d7c6c24a902ed89188fcd5825bc989dd2ee2700efe24bc62d5bc9958fc15` |
| `evidence.json` | `a7e1240eb52ec13217c9e9f907f96bb0c754978f61509d795005c6f3be5ef79e` |
| `eval-scorecard.json` | `ac719566263bd12015f6cd75be674462c59bee22833a5b52b8214e56b83a54ab` |
| `duel-replay.json` | `ac18257dc5fdc98dbbb5a19bbb0fd7ad271ded6770708f2dd7d1f3fd922a6e3e` |
| `scenario-vectors.json` | `b6c820e9139fbc1dd11ef99b229cea90e837e43ad64ec9e6cb5209658cf71e97` |

## Limitations

- Simulation only; not tax, accounting or legal advice.
- Five synthetic presets, not arbitrary operations.
- Post-2026 reference rates are estimates. The 8.8% / 11.8% / 5.9% values are engine inputs, not settled statutory rates.
- The 2029–2032 IBS ramp in the engine is a model assumption layered on the statutory legacy step-down.
- Imposto Seletivo preset rates are hypothetical; they are not rates enacted by LC 214/2025.
- `net_cash_payable_brl` is displayed as gross debit before credits because recoverable credits are zero in all 45 generated rows.
- Two known engine presentation caveats are labelled in the UI: an IPI proof-node gap on `industria-moveis` 2025/2026 and a R$ 0.01 independently-rounded total mismatch on `bebida-acucarada` 2025/2026.
- The upstream engine repository is private and the pinned commit has no LICENSE. The vendored files are an audit reference, not a runnable independent engine distribution; the owner-granted redistribution statement is in `PROVENANCE.md`.
- NF-e upload was built and tested but is not shown in production because the full Layer-1 security/parser bar was not met.

## Three-minute demo path

1. Open https://somi-fiscal.vercel.app with no login.
2. Sweep 2025→2033 for `Indústria de móveis — venda B2B` and compare composition changes.
3. Open proof/citations and the coverage labels, including proof-gap notes.
4. Open the recorded duel and compare model output with the engine reference.
5. Open evidence: Receita receipt counts, negative control and not-covered list.
6. Export CSV.
7. Open Scenario Lab only after reading its hypothetical-only warning.
