# Final freeze evidence — Somi Fiscal

Frozen at 2026-11-30 08:03 UTC.

## Deployment

| Item | Value |
|---|---|
| Public production URL | https://somi-fiscal.vercel.app |
| Production access | HTTP 200, zero login |
| Vercel project | `caiotheodoros-projects/somi-fiscal` |
| Production deployment | `dpl_28ugLHTfu5aTL4Cqb12J8cxgnSDe` |
| Deployment URL | `https://somi-fiscal-3ohfuhpmp-caiotheodoros-projects.vercel.app` |
| Deployed product commit | `01c5491d483c0cd045873a33ad36425d4edec622` |
| GitHub CI on deployed commit | success (`ci` run 46378001773) |

The generated Vercel deployment URL may be protected by Vercel authentication; judges should use only the production alias `https://somi-fiscal.vercel.app`, which is public.

## Verification at freeze

| Check | Result |
|---|---|
| TypeScript | pass |
| Unit tests | 559 passed across 14 files |
| Static production build | pass; `/` 46.9 kB, first load 150 kB |
| End-to-end golden path + chaos | 32 passed, 3 intentionally skipped |
| Static fallback checks | 14 pass, 2 warnings, 0 failures |
| Release compliance | pass, 0 errors; warnings confined mostly to research/test/video documents and documented upstream licence status |
| Swarm closure | pass with residual limitations documented in `swarm/wiki/final-closure.md` |

The three skipped browser tests are NF-e upload/security tests. NF-e upload is intentionally hidden from production because the full Layer-1 parser/security bar was not met.

## Static artifact hashes

| Artifact | SHA-256 |
|---|---|
| `public/data/presets.json` | `82d9d7c6c24a902ed89188fcd5825bc989dd2ee2700efe24bc62d5bc9958fc15` |
| `public/data/evidence.json` | `a7e1240eb52ec13217c9e9f907f96bb0c754978f61509d795005c6f3be5ef79e` |
| `public/data/eval-scorecard.json` | `ac719566263bd12015f6cd75be674462c59bee22833a5b52b8214e56b83a54ab` |
| `public/data/duel-replay.json` | `ac18257dc5fdc98dbbb5a19bbb0fd7ad271ded6770708f2dd7d1f3fd922a6e3e` |
| `public/data/scenario-vectors.json` | `b6c820e9139fbc1dd11ef99b229cea90e837e43ad64ec9e6cb5209658cf71e97` |

## Evidence boundaries retained at freeze

- contabench is the only tax engine.
- RFB receipt: 10,000 vectors, 9,897 compared, 103 rejected by input rules, 0 discrepancies in `vBC`, `vIS`, `vCBS`, `vIBS`, `pRedAliq`; negative control 11/986.
- RFB receipt validates arithmetic given supplied rates only. It does not validate future rates, legacy taxes, credits, Simples, ISS situs/withholding, export treatment or the art. 348 cash waiver.
- Post-2026 rates are estimated engine inputs. Imposto Seletivo preset rates are hypothetical.
- Duel evidence is real recorded replay, not live inference and not confirmatory benchmark evidence.
- Scenario Lab is hypothetical cash-timing arithmetic only.
- `net_cash_payable_brl` is labelled as gross debit without credits.
- Known engine presentation caveats are labelled in the UI: IPI proof-node gap on `industria-moveis` 2025/2026 and R$ 0.01 independently-rounded total mismatch on `bebida-acucarada` 2025/2026.
- Upstream contabench is private and the pinned commit has no LICENSE; redistribution permission and audit hashes are documented in `PROVENANCE.md`.

## Freeze-note commit semantics

This file is documentation-only. The validated product commit is `01c5491d483c0cd045873a33ad36425d4edec622`. Committing this freeze note is documentation-only and does not change product code or generated artifacts; any later Vercel deployment of that documentation commit serves the same application source and generated data artifacts.

## Addendum — 2026-11-30, about 13:30–13:40 UTC (hardening pass, before any redeploy)

The text above is the freeze note as committed and is left unchanged. This addendum records what was re-checked afterwards, one correction, and the state of the uncommitted working tree.

### Deployed state, re-checked

| Item | Value | How checked |
|---|---|---|
| Repository HEAD | `9de366f454ebc58b65c4170b49d83fb0197d455a` (local `main` equals local `origin/main`) | `git rev-parse` |
| Validated product commit | `01c5491d483c0cd045873a33ad36425d4edec622` | unchanged |
| Production alias | HTTP 200, no login | unauthenticated request |
| Deployment referenced by the production HTML | `dpl_2SDyvqbT4C1SuVoRiTFPCwGhhGP7` | string search in the served HTML |
| Served manifest | `21a0a433a2f3913b2905b75f7f92c5c31227378ac1a940fa7aeff6e6c4841191` | fetched and hashed |
| Served artifacts | the five hashes in the table above | fetched and hashed; identical to the repository files at HEAD |

Correction: the deployment table above names `dpl_28ugLHTfu5aTL4Cqb12J8cxgnSDe`. The alias now serves `dpl_2SDyvqbT4C1SuVoRiTFPCwGhhGP7`, which is consistent with the later documentation-only commit `9de366f` having been deployed, as the last paragraph above anticipated. The served artifacts are unchanged. The Vercel dashboard was not consulted, so the mapping from deployment to commit is inferred, not verified.

Not re-verified here: GitHub CI status for `9de366f` (the unauthenticated API refused the request), the unit, end-to-end and static fallback counts (taken from the freeze note and the regrade), and the Receita receipt (not regenerated).

### Working tree, not frozen and not deployed

The model-evidence artifacts were regenerated at `2026-11-30T13:36:24Z` with the same engine commit. `presets.json`, `evidence.json` and `scenario-vectors.json` are byte-identical to the deployed files.

| Artifact | SHA-256 in the working tree | Against deployed |
|---|---|---|
| `public/data/artifact-manifest.json` | `195f85e8f27c1c0d86233532822a5c99c3729c3359ab87a32de59c6205ecad84` | changed (timestamped; changes on every export) |
| `public/data/eval-scorecard.json` | `de4262c00006c26c942d7f9283cb823f4ac99197c8a57bb4f5e03ccece89c38e` | changed |
| `public/data/duel-replay.json` | `7ad8a1d986216e996c5d20637f3956357d78c95a1b50e41efd8bb75af14efdd6` | changed |
| `public/data/prompt-materials.json` | `64dba5c283f201d80b24598ad648bcd718ee2263075a249a82c942d6d71faee8` | new, listed under `supplementary_artifacts` |

`python3 submission/verify_hashes.py --offline` passes on the working tree (every file matches its manifest entry). Without `--offline` it fails against production, which is the correct result until the working tree is deployed. None of this is a freeze: the working tree had failing unit tests and a failing typecheck in files under change when this was written.

**Integrator TODO:** after integration, the final export, commit and deploy, add a new dated section below with the product commit, deployment identifier, test counts and the output of `python3 submission/verify_hashes.py` (it must print `result: PASS`). Do not edit the sections above.

## Final integrated freeze — 2026-11-30 15:00 UTC

| Item | Value |
|---|---|
| Product commit | `839758507e017f54b711705896685b342f5bb171` |
| Production deployment | `dpl_9K6PbtMQdKCgWtjDyAc7ieSPjkHn` |
| Public production URL | https://somi-fiscal.vercel.app |
| Production HTML sha256 | `b85b0daa83193a0e49bcb2d19a7a17e523c898427b40ab740540379b07e6fa2b` |
| GitHub CI | success, run 46443232866 |

Verification: TypeScript pass; 617 unit tests across 16 files passed; 42 end-to-end tests passed and 3 NF-e tests intentionally skipped; accessibility regression suite 10/10 passed; static fallback 14 pass/2 warnings/0 failures; release compliance 0 errors/178 warnings/243 info; `npm audit` and `npm audit --omit=dev` both zero vulnerabilities; `python3 submission/verify_hashes.py` printed PASS for all seven artifacts. Build: `/` 70.5 kB, first-load JS 173 kB.

Production artifact hashes match the table in `submission/submission-draft.md`. The new narrated post-rebrand production video was recorded from the immediately preceding deployment `dpl_JA38CEXwH8M7erh3DKfsjiKBpTY6`; that deployment differs only by documentation/video metadata; its hashes and limits are recorded in the same file. A later commit that only updates this documentation and video pipeline metadata does not change product code or generated artifacts.


## Timeline-interface freeze — 2026-11-30 16:45 UTC

| Item | Value |
|---|---|
| Product commit | `1a45c58af64f8ec8bc0722419bf3ecf5abdecae8` |
| Production deployment | `dpl_Ai7Fu95GcynJgTNsxqJfSMz4EV3t` |
| Public production URL | https://somi-fiscal.vercel.app |
| Production HTML sha256 | `a3015ad4a2ee6ca8df99834979908eab0d43cd0ad2571d36e39a15ba016e91c4` |

Verification for this interface: TypeScript pass; 617 unit tests across 16 files passed; production end-to-end suite 41 passed and 4 intentionally skipped; static production build `/` 68.3 kB and first-load JS 171 kB; release compliance 0 errors; production artifact verification printed PASS for all seven artifacts. Scripted production checks found zero page errors and no horizontal page overflow at 390, 1280 and 1440 px. A visible-Chrome product recording re-verified the corrected desktop layout and the guided-tour/proof/footer journey.

The deterministic voice guide is implemented as browser speech synthesis of a fixed artifact-derived script. In the Linux test Chrome used for evidence, `speechSynthesis.getVoices()` exposed zero voices, so audible speech is not validated there; the deterministic visual script, start/stop state and timeline progression are validated.

Primary current video evidence: `<local-screencast>/rec-8aa5a74f-edited.mp4`, sha256 `46ddd58c281a3495348c028a37293b9906db634d29804f4f58bc06275eba7765`, 26,537,466 bytes, 33.3 seconds. This supersedes the earlier narrated dashboard video, which shows the superseded interface.

## Working integration snapshot — 2026-11-30 22:05 UTC (pre-freeze, active iteration)

This section records the current pre-freeze Ramp/Stack interface, Path A engine lockstep (`caiotheodoro/contabench` @ `381ad9e3edddf52f209a601eeb0f5e05b8ed5da2`, Apache-2.0), complete voice-mode removal, sectoral-shock contrast strip, and companion Zenodo preprint citation (`https://doi.org/10.5281/zenodo.24697525`, exploratory SPED study outside submitted code).

| Artifact | SHA-256 (`contabench@381ad9e3eddd`) |
|---|---|
| `public/data/artifact-manifest.json` | `0d25876ebd71f8862a0b838e2347574a88d2da13064452595ffde8cb304df4b0` |
| `public/data/duel-replay.json` | `b342e37acffa732449b77cef9b5a68ac6f8d4542cf272efbee1fa28f5abb82a8` |
| `public/data/eval-scorecard.json` | `de4262c00006c26c942d7f9283cb823f4ac99197c8a57bb4f5e03ccece89c38e` |
| `public/data/evidence.json` | `0f5ae1be6a717e0d9e25682de3c3514b7b23d492b639547f4e189e33f395f32f` |
| `public/data/presets.json` | `ac81fe842981ae19921922df79e716e1e32ca1e1307ef43bde686c1c385af765` |
| `public/data/scenario-vectors.json` | `b6c820e9139fbc1dd11ef99b229cea90e837e43ad64ec9e6cb5209658cf71e97` |
| `public/data/prompt-materials.json` | `354ff2d346c02c787ac5ef89fc9c24fa6bb36c3edd3330061a6e235020b196e5` |

Verification: TypeScript pass; `617` unit tests across `16` files passed; static production build `/` `68.8 kB` and first-load JS `172 kB`; release compliance `--upstream ../contabench` `0` errors (`0` upstream-license warnings); static fallback `14` pass / `0` failures. Public human-voiced YouTube video URL to be inserted before the final Hack Brasil 23:59 BRT freeze.

## Pre-freeze hillclimb snapshot — 2026-11-30 23:54 UTC (`contabench@00efd98e2237`, PUBLIC Apache-2.0)

Added counterfactual Senate reference-rate sensitivity (`24,5%` / `26,5%` / `28,0%` computed offline by `contabench` in `rate-sensitivity.json`), zero-dependency deterministic `XLSX` export, interactive human sign-off bar (`Aprovar referência` / `Escalar para contador`) inside `#duelo`, live Web Crypto SHA-256 artifact verifier in `#evidencia`, and `1200×630` OpenGraph social card (`public/og-somi-fiscal.png`).

| Artifact | SHA-256 (`contabench@00efd98e2237`) |
|---|---|
| `public/data/artifact-manifest.json` | `101966836479814c0a11e6a4ee44bbb60b853a8ad5d96040861befd55439c7f9` |
| `public/data/duel-replay.json` | `b342e37acffa732449b77cef9b5a68ac6f8d4542cf272efbee1fa28f5abb82a8` |
| `public/data/eval-scorecard.json` | `de4262c00006c26c942d7f9283cb823f4ac99197c8a57bb4f5e03ccece89c38e` |
| `public/data/evidence.json` | `97dda6e4ac746e052d962b6b40b396d1e3995616666438153acf21530b5e8e47` |
| `public/data/presets.json` | `29cd71a88463f3f0b92f4a4358e90c0081a2913cc323daab44a43c481baed52f` |
| `public/data/scenario-vectors.json` | `b6c820e9139fbc1dd11ef99b229cea90e837e43ad64ec9e6cb5209658cf71e97` |
| `public/data/prompt-materials.json` | `675d6b3da6ea7f83b6e6050aadf79fc9a1b0733503e95e81020ce790036adc6f` |
| `public/data/rate-sensitivity.json` | `205babdde18fc9d301c44a4275182949864120436c064f54013153c53031393a` |
