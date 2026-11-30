# Somi Fiscal

Deterministic Brazilian CBS/IBS tax-transition simulator with auditable proofs and model-vs-engine evaluation.

> Em 1º de janeiro de 2027, a CBS substitui PIS/Cofins. O Somi Fiscal mostra, ano a ano até 2033, quanto imposto incide na sua operação, com cálculo determinístico conferido contra a calculadora da Receita e a lei citada em cada linha. **A IA explica; quem calcula é o motor.**

Split-payment framing: split payment está previsto nos arts. 31–35 da LC 214/2025, mas sua implementação é gradual e depende de ato conjunto do CGIBS e da Receita. O produto pode simular cenários explícitos; nunca apresenta esses cenários como regra em vigor.

## Status

This repository is being assembled for a hackathon submission. The executable contract is `contracts/release-contract.json`; the professional execution brief is `docs/SHARPENED-BRIEF.md`.

## Verify

```bash
npm ci
npm run validate
```

## Evidence rule

No transcribed benchmark numbers. Product copy and documentation must trace numbers to generated artifacts under `public/data/`, `validation/`, or committed upstream receipts listed in `PROVENANCE.md`.
