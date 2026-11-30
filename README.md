# Somi Fiscal

Deterministic Brazilian CBS/IBS tax-transition simulator with auditable proofs and recorded model-vs-engine evaluation.

> Em 1º de janeiro de 2027, a CBS passa a ser cobrada e PIS/Cofins são extintos. O Somi Fiscal mostra, ano a ano até 2033, o imposto calculado em cinco operações sintéticas de exemplo. A aritmética CBS/IBS/IS do motor foi comparada com a calculadora open-source da Receita no escopo medido; lacunas de cobertura são explícitas. **Quem calcula é o motor; o modelo é só comparado com ele.**

Production: https://somi-fiscal.vercel.app

## What it is

- Five synthetic preset operations across 2025–2033, generated offline by `contabench` and rendered as static artifacts.
- Per-row proof steps, citations, formulas, inputs, outputs and coverage labels.
- Recorded model-vs-engine replay; no live model call and no fabricated benchmark.
- Explicit hypothetical Scenario Lab for split-payment cash timing. Split payment is in LC 214/2025 arts. 31–35, but implementation is gradual and depends on a joint CGIBS/Receita act; the product never presents it as a rule in force.
- CSV export and human-review/sign-off framing.
- Apache-2.0 codebase with hashed artifact and vendored-engine provenance.

## What it is not

- Not tax, accounting or legal advice.
- Not arbitrary-invoice calculation: the production floor is the five presets.
- Not a live LLM demo: duel examples are recorded runs.
- Not a claim that the Receita certified individual rows or future rates.
- Not a full legacy-tax oracle. ICMS/ISS/PIS/Cofins/IPI modelling, credits, Simples, ISS situs/withholding and the art. 348 cash waiver are outside the Receita receipt unless separately labelled.

## Evidence boundary

The upstream differential fuzz receipt compared **9,897 of 10,000** generated vectors against Receita Federal's `calculadora-rtc-regime-regular` (`f1eebd7ce3157423b1a6aaca7dc1d6c3395452c4`, DB `V0073`) with **0 discrepancies** in `vBC`, `vIS`, `vCBS`, `vIBS` and `pRedAliq` at zero tolerance; **103** inputs were rejected by RFB input rules. A negative control using the wrong rounding mode produced **11 discrepancies in 986** compared cases, showing the check can fail.

That receipt validates arithmetic given the supplied rates. It does not validate post-2026 reference rates, legacy taxes, credits, Simples Nacional, ISS situs/withholding, export treatment or the art. 348 cash waiver. The UI repeats these limits next to the evidence.

## Verify locally

```bash
npm ci
npm run validate
npm run test:e2e
```

`npm run validate` runs typecheck, the unit suite, the compliance gates, the static fallback checks and a production static build. `npm run test:e2e` serves the built `out/` directory and runs the Playwright suite against it, so run it after `npm run validate`. If Playwright has no browser installed, point `PLAYWRIGHT_CHROME_PATH` at a local Chrome or Chromium binary.

Test counts are not repeated here because they change with the suite; the counts recorded at freeze are in `submission/FREEZE.md`. NF-e browser tests are intentionally skipped because that unfinished Layer-1 feature is hidden from production.

## Engine and provenance

`contabench` is the only tax engine. The generated artifacts pin `caiotheodoro/contabench` commit `9a708df74f5916ffdaad70efc75fec8c1f17c503`; three source files are vendored verbatim under `engine/contabench_vendored/` for audit reference. The upstream repository is currently private and has no LICENSE at the pinned commit, so those files are a non-runnable reference in this repository; redistribution permission and hashes are documented in `PROVENANCE.md`.

Generated artifact hashes are in `public/data/artifact-manifest.json`. See `PROVENANCE.md` for the complete evidence inventory and verification command.

## Demo video script

`docs/video/final-demo-script.md` is the only current script. `docs/video/script-a.md`, `script-b.md`, `script-c.md` and `storyboard.md` are superseded exploratory drafts; each file says why and where its full text is kept in git history.

## License

Apache-2.0. See `LICENSE` and `PROVENANCE.md`.
