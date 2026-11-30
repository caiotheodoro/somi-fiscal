# Somi Fiscal

Deterministic Brazilian CBS/IBS tax-transition simulator with auditable proofs and model-vs-engine evaluation.

> Em 1º de janeiro de 2027, a CBS passa a ser cobrada e PIS/Cofins são extintos. O Somi Fiscal mostra, ano a ano até 2033, o imposto calculado em cinco operações sintéticas de exemplo. A aritmética CBS/IBS/IS do motor foi comparada com a calculadora da Receita no escopo medido; lacunas de cobertura são explícitas. **Quem calcula é o motor; o modelo é só comparado com ele.**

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

## License

Apache-2.0. See `LICENSE` and `PROVENANCE.md` for third-party/vendored evidence provenance.
