# Somi Fiscal — hackathon submission

Final integrated state: 2026-11-30. Operator-only fields remain marked rather than guessed; details are in `submission/OPERATOR-CHECKLIST.md`.

## Event and team

| Field | Value |
|---|---|
| Hackathon / event, track, deadline/form URL | **operator-required** |
| Team name/members/contact e-mail | **operator-required** |
| Public video URL | **operator-required** — final video files exist locally but have not been uploaded to a public host |
| Eligibility of pre-existing code | **operator-required** — `contabench` predates this repository |
| Human tax/legal reviewer | **none** — do not imply professional review |

## Links

| Item | Value |
|---|---|
| Production URL | https://somi-fiscal.vercel.app |
| Repository | https://github.com/caiotheodoro/somi-fiscal |
| License | Apache-2.0 (`LICENSE`) |
| Product commit | `839758507e017f54b711705896685b342f5bb171` |
| Production deployment | `dpl_9K6PbtMQdKCgWtjDyAc7ieSPjkHn` |
| Engine reference | `caiotheodoro/contabench` @ `9a708df74f5916ffdaad70efc75fec8c1f17c503` (private/licenseless upstream; redistribution documented in `PROVENANCE.md`) |
| Receita reference | `ReceitaFederal/calculadora-rtc-regime-regular` @ `f1eebd7ce3157423b1a6aaca7dc1d6c3395452c4`, DB `V0073` |

## One-liner

A zero-login simulator of Brazil's 2025→2033 indirect-tax transition in which a deterministic law-as-code engine computes every amount, each row carries proof steps and coverage labels, and recorded language-model answers are compared with the engine as a replay.

**PT-BR:** Quem calcula é o motor; o modelo só é comparado com ele.

## What is shipped

1. Five synthetic preset operations across nine statutory eras, 2025–2033.
2. Engine-generated proof steps, legal citations, formulas, inputs and outputs per selected row.
3. Explicit coverage labels separating arithmetic compared with Receita Federal's calculator, legacy-tax model output, estimated rates, hypothetical assumptions and out-of-scope material.
4. A recorded model-vs-engine replay with 16 annotated examples, strict centavo accuracy as primary metric, tolerance accuracy labelled separately, prompt-hash reproduction materials, curation tiers and upstream provenance caveats.
5. A hypothetical split-payment Scenario Lab that computes cash timing only and is off by default.
6. CSV export, accessibility-oriented responsive warm-paper Somi interface, static artifact manifest and provenance files.

NF-e upload remains hidden because there is no uploaded-invoice engine path behind it and the full security/parser bar was not met.

## Evidence

### Receita receipt

10,000 generated vectors; 9,897 compared; 103 rejected by calculator input rules; 0 discrepancies in `vBC`, `vIS`, `vCBS`, `vIBS`, `pRedAliq`; negative control 11 discrepancies in 986 cases. Tolerance: R$ 0.00. This validates arithmetic given supplied rates only. It does not validate future rates as law, legacy ICMS/ISS/PIS/Cofins/IPI, credits, Simples, ISS situs/withholding, export treatment or the art. 348 cash waiver.

### Model evidence

Pilot-only, development/calibration rows, no confirmatory test-split score and no recorded run dates. Strict `centavo_accuracy` is now primary; upstream `exact_accuracy` is explicitly labelled as a ±R$ 0.05 tolerance. Prompt-hash reproduction materials are shipped as `public/data/prompt-materials.json` and pinned in the manifest. Six replay examples are explicitly tiered `contestable_premise`; `dev_T6_0002` is annotated because the closed-book answer matching legacy ISS is not a model error under the benchmark's netting premise.

### Verification of the integrated product commit

| Check | Result |
|---|---|
| GitHub CI | success, run 46443232866 |
| TypeScript | pass |
| Unit tests | 617 passed across 16 files |
| End-to-end | 42 passed, 3 intentionally skipped NF-e tests |
| Accessibility regression suite | 10/10 passed |
| Static fallback | 14 pass, 2 warnings, 0 failures |
| Release compliance | 0 errors, 178 warnings, 243 info |
| Dependency audit | 0 vulnerabilities with and without dev dependencies |
| Production artifact verification | `python3 submission/verify_hashes.py` → PASS for all 7 artifacts |

Production was re-checked unauthenticated at HTTP 200 with zero login. Served artifact hashes are in `submission/FREEZE.md` and reproducible with `submission/verify_hashes.py`.

### Performance/accessibility measurement limits

The pre-rebrand performance report is historical only. For the integrated deployment, the production build is `/` 70.5 kB and first-load JS 173 kB. A limited same-VM curl probe measured root TTFB p50 74.4 ms, p90 90.3 ms, max 246.5 ms; the run overlapped video encoding, so maxima are noise-affected. No Lighthouse, Brazil vantage-point, real-device or cache-miss claim is made. Accessibility evidence is a programmatic regression/smoke suite, not WCAG certification or human screen-reader review.

## Video

A new narrated pt-BR product video was recorded against production deployment `dpl_JA38CEXwH8M7erh3DKfsjiKBpTY6` after the rebrand; the current production deployment `dpl_9K6PbtMQdKCgWtjDyAc7ieSPjkHn` differs only by documentation/video metadata and serves the same application artifacts. It is 3:00, 1920×1080, product-led, no music, no login, with real scripted browser actions and synthetic Piper narration. Recorder log: 1,429 captured frames, 0 page errors, 0 bad responses, HTML sha256 `b85b0daa83193a0e49bcb2d19a7a17e523c898427b40ab740540379b07e6fa2b`.

Primary local file: `/home/ubuntu/somi-video2/out/somi-fiscal-demo-pt-BR.narrated.mp4`, sha256 `2d989c297289573c675a58201462145f8b464edf86d98748991ac9aa4a2075eb`, 18,969,112 bytes. Captioned/burned, silent and narration-only variants are in the same directory. Captions, timeline, contact sheet and record log are committed under `docs/video/final-assets/`; media files are intentionally gitignored. Public upload remains operator-required.

## Artifact hashes

| Artifact | SHA-256 |
|---|---|
| `artifact-manifest.json` | `ca015e69a3660c0951f7f725aa2d2c0053a776154d42fe117d77b40d11d1df19` |
| `duel-replay.json` | `b342e37acffa732449b77cef9b5a68ac6f8d4542cf272efbee1fa28f5abb82a8` |
| `eval-scorecard.json` | `de4262c00006c26c942d7f9283cb823f4ac99197c8a57bb4f5e03ccece89c38e` |
| `evidence.json` | `a7e1240eb52ec13217c9e9f907f96bb0c754978f61509d795005c6f3be5ef79e` |
| `presets.json` | `82d9d7c6c24a902ed89188fcd5825bc989dd2ee2700efe24bc62d5bc9958fc15` |
| `scenario-vectors.json` | `b6c820e9139fbc1dd11ef99b229cea90e837e43ad64ec9e6cb5209658cf71e97` |
| `prompt-materials.json` | `64dba5c283f201d80b24598ad648bcd718ee2263075a249a82c942d6d71faee8` |

## Limitations

- Simulation only; not tax, accounting or legal advice. No human tax professional reviewed it.
- Five synthetic presets, not arbitrary operations.
- Post-2026 reference rates are estimated engine inputs, not settled statutory rates; the 2029–2032 IBS ramp and Imposto Seletivo preset rates are assumptions/hypotheses.
- `net_cash_payable_brl` is displayed as the engine-calculated amount to collect; the interface does not present it as settled legal tax due.
- The upstream engine repository remains private and licenseless, so independent rerunning is limited. The owner's redistribution statement is in `PROVENANCE.md`; publishing/licensing upstream remains an operator decision.
- No serverless/live model duel; replay is the shipped evidence boundary.
- No xlsx export; CSV is the verified export.
- No WCAG certification, Lighthouse score, real-device measurement or human tax/legal review.
