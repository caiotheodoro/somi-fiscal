# Somi Fiscal — fresh adversarial re-grade

Re-graded at 2026-11-30 10:12 -03 against the original execution plan, the frozen release contract, the live production deployment, and the adversarial closure reports.

- Repository HEAD: `9de366f454ebc58b65c4170b49d83fb0197d455a`
- Validated product commit: `01c5491d483c0cd045873a33ad36425d4edec622`
- Production: https://somi-fiscal.vercel.app
- Vercel deployment: `dpl_2SDyvqbT4C1SuVoRiTFPCwGhhGP7`

## Fresh verification results

| Check | Result |
|---|---|
| `npm run validate` | PASS |
| Unit tests | 559 passed / 14 files |
| Production build | PASS |
| E2E golden path + chaos | 32 passed, 3 intentionally skipped hidden-NF-e tests |
| Release compliance | PASS, 0 errors, 88 warnings |
| Static fallback | 14 pass, 2 warnings, 0 fail |
| Production artifact hashes | all 5 match the served manifest |
| Production HTML | HTTP 200, zero login, no NF-e UI, updated open-source evidence copy |
| `npm audit --omit=dev` | 2 unresolved advisories: moderate direct `next`, high transitive `postcss` |
| `npm audit` all deps | 8 advisories total, including critical dev-only Vitest/Tinypool advisories |

## Grades

| Area | Grade | Verdict |
|---|---:|---|
| Hard Layer-0 contract | A- | All required elements exist: public zero-login URL, presets 2025–2033, proof/citations, coverage labels, replay duel, sign-off framing, CSV, README/license/provenance/submission/video. |
| Production and integration | A- | Vercel alias is public; CI green; artifact hashes match; mobile and chaos paths pass. GitHub Pages remains a failed/manual-only side path. |
| Deterministic engine use | B+ | Single-engine rule holds and artifacts are reproducible/hashed. Engine remains private and its pinned commit has no LICENSE; full RFB fuzz receipt was not independently regenerated at freeze. |
| Legal/evidence copy in live UI | B+ | Major overclaims were removed and caveats are visible. Remaining risk is concentrated in duel/example selection and evaluation-metric labelling, not the main simulator copy. |
| Model/evaluation evidence | C+ | Real recorded outputs exist and pilot status is disclosed, but evidence is dev/calibration-only, run dates are absent, prompt hashes are not independently reproducible from shipped prompts, and `exact_accuracy` is not centavo-exact. |
| Layer 1 | C | Scenario Lab and Proof-DAG UI shipped; NF-e correctly hidden but unfinished; no xlsx; no live-ish duel/serverless enhancement. |
| Security/privacy | B- | NF-e attack surface is hidden from production, but dependency advisories remain and no full axe/accessibility/security scan was run. |
| Performance/static fallback | B | Static payload budget passes (~23.6 kB gzip artifact payload; 150 kB first-load build), offline/chaos fallback passes. No measured production cold/warm latency or Lighthouse report. |
| Submission package | B | Submission draft, freeze evidence, final script, proof video, screenshots and final test report exist. Missing event/track/team/contact details and a polished narrated hackathon video. |
| Repository hygiene | B- | Compliance passes but 88 warnings remain, mostly research/video/test-document noise, synthetic identity fixtures, machine-local paths, and stale exploratory scripts. |

## What is left, in priority order

### P0 — fix before calling the submission fully excellent

1. **Duel curation is still weaker than the product thesis.** Five replay items depend on the art. 47 split-payment/credit-pooling premise; two export trajectory rows have truth `0.00` and teach little; `dev_T6_0008` includes an unparseable/token-cutoff failure. They are shown, but not sufficiently annotated as contestable or low-value examples.
2. **Scorecard “acerto piloto” uses `exact_accuracy`, not `centavo_accuracy`.** Upstream analysis says `exact_accuracy` has a tolerance; the stricter centavo figure is lower. The UI does not disclose that distinction.
3. **Prompt evidence is not fully reproducible.** The artifact shows `prompt_pt` and a hash, but the hash is of system prompt + arm prompt, and the oracle-statute prompt text is not shipped; a judge cannot recompute the displayed hash from the artifact alone.
4. **Model-run dates are missing.** The plan asked for exact names/dates/prompts/raw outputs. Names, prompts/raw outputs and hashes exist; exact run dates do not.
5. **Upstream engine auditability is limited.** `contabench` is private/404 to judges and the pinned commit has no LICENSE. The owner-grant note is honest, but full independent reruns are impossible for judges.
6. **No human legal/tax professional review occurred.** The legal copy was machine-reviewed against primary sources, but not signed off by a human tax professional.

### P1 — important polish/verification gaps

7. **No polished narrated final video.** There is a final 57-second screen-recording proof video and a written 2:30–3:00 narration script, but not a finished narrated hackathon submission video.
8. **Submission is missing event-specific fields.** Track, hackathon name, team/contact and any required forms cannot be filled without information outside the repo.
9. **Dependency advisories remain.** Production dependency audit: moderate `next`, high transitive `postcss`. Dev audit includes critical Vitest/Tinypool advisories. Static deployment reduces runtime exposure but does not remove build/supply-chain risk.
10. **No measured production performance report.** Static payload and fallback budgets pass, but cold/warm TTFB, Lighthouse and interaction timing are unmeasured.
11. **No full accessibility audit.** Basic landmarks, skip link, focus styles and mobile checks exist; axe/WCAG audit does not.
12. **Scenario rounding warning remains.** One half-cent tie differs between half-even and half-up implementations. It is disclosed in static checks but not prominent as a product limitation.

### P2 — optional or explicitly cut scope

13. **NF-e upload remains unfinished and hidden.** Parser/masking gaps are documented; keeping it hidden is correct, but the Layer-1 feature is not shipped.
14. **No xlsx export.** CSV shipped; xlsx was optional.
15. **No live-ish duel or serverless oracle enhancement.** Replay-first floor shipped; serverless was enhancement only.
16. **GitHub Pages workflow is manual-only after permission failures.** Harmless but cosmetic noise remains in workflow history.
17. **Research/video/doc hygiene warnings remain.** Exploratory scripts A/B/C contain stale wording/numbers even though `final-demo-script.md` supersedes them.

## Bottom line

The product passes its hard Layer-0 contract and is defensible as a carefully labelled demo of a deterministic tax-transition engine. It is not yet a maximally rigorous hackathon submission: the remaining work is evidence curation/reproducibility, dependency remediation, human legal review, production performance/accessibility measurement, event-specific submission details, and a narrated final video.
