# Sharpened execution brief — Somi Fiscal

## What a top professional would do beyond the original plan

A top Brazilian indirect-tax engineer, benchmark researcher, and hackathon product lead would not start by creating more UI surface. They would first freeze a small externally checkable statutory core, reproduce the Receita Federal differential receipt, trace every displayed number to a generated artifact, and treat the product as an evidence browser for that verified core. They would also separate three things that are often blurred: enacted law, official estimated rates, and hypothetical cash-flow scenarios.

## Rawest material to start from

Primary sources and executable evidence, not summaries:

1. LC 214/2025, EC 132/2023, LC 116/2003, LC 123/2006, Lei 9.430/1996 and NT 2025.002.
2. Receita Federal's pinned MIT calculators and Flyway migration data.
3. `contabench` source, committed receipts, generated proof-DAGs, raw model JSONL outputs, and measurement artifacts.
4. Actual browser traces, network logs, screenshots, deployment logs, and malformed-input corpora.

## Methods and tools a professional would use

- Law-as-code with bi-temporal validity windows and exact `Decimal` arithmetic.
- Differential fuzzing against Receita Federal's calculator, plus metamorphic tests for scaling, permutation, boundary dates, extremes, and rounding accumulation.
- Independent reimplementation only as a verification oracle for scenario arithmetic, never as a second production tax engine.
- Strict schema validation, artifact hashing, provenance manifests, contamination/leak gates, and deterministic replay.
- Browser-driven adversarial QA: malformed XML/XXE, offline/key-missing fallback, mobile widths, cold/warm latency, console/network failure gates.
- Primary-source legal copy review with claim/evidence matrix.
- Pre-registered evaluation discipline: no heldout tuning, no cherry-picked model rows, no fabricated latency or accuracy.

## Independent evidence that the result is right

Not the builder and not the narrator:

1. The pinned Receita Federal calculator disagreeing or agreeing on independent vectors.
2. A clean independent arithmetic checker for scenario cash timing.
3. Mechanical artifact-to-UI claim tracing.
4. Browser/network evidence showing fallback behavior and no raw XML leakage.
5. A skeptical reviewer attempting to break legal copy, XML security, and evaluation claims.
6. Byte-level reproducibility of generated artifacts from seed and source hashes.

## Rewritten mission used for this execution

Build the smallest excellent zero-login production product that lets a judge feel the 2025→2033 Brazilian indirect-tax transition in under three minutes: choose a preset operation, move across statutory years, inspect exact deterministic tax amounts with per-row citations and proof-DAG provenance, compare real recorded model behavior against the deterministic engine, and export the result. Every factual or numeric claim must be mechanically traceable to a committed generated artifact. Use the existing `contabench` engine as the only tax engine; static artifacts are the resilience floor. Add NF-e upload, hypothetical split-payment cash-timing simulation, live model comparison, and advanced visualization only when independent verification shows they are safe and correct. Prototype experimentally resolvable choices, measure them, and recommend the winner from observed evidence. Leave legal/accounting judgment, final narration, and subjective product positioning to the human operator.

## Experimental choices to settle rather than assert

1. Static-only oracle vs optional serverless oracle: measure cold/warm latency, failure rate, fallback correctness, and build complexity.
2. Static proof panel vs interactive proof-DAG explorer: measure task completion, console errors, mobile usability, and implementation cost.
3. CSV-only vs `.xlsx` export: measure dependency weight, implementation risk, and user value.
4. Live duel vs replay-first duel: measure timeout/failure behavior and judge comprehensibility.
5. Scenario Lab integrated vs hidden explainer: promote only if independent arithmetic cross-check and legal copy review pass.

## Frozen baseline/spec

- `contabench` commit `9a708df` is the source engine baseline.
- RFB differential receipt: `data/manifests/rfb_diff_fuzz_receipt.json` in `contabench`; numbers may be repeated only from generated evidence artifacts.
- Layer 0 is the release floor. Layer 1 is hidden unless verification passes. Layer 2 is cut by default.
- No universal split-payment countdown, no interception-as-fact, no 75%-per-invoice claim, no exact future rates as settled law, no unverified “every centavo” claim, no fabricated benchmark/latency numbers.
