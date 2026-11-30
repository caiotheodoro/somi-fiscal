# Somi Fiscal — hackathon submission

Status of this document: every value below was either re-checked on 2026-11-30 (about 13:30–13:40 UTC by the build machine's clock) or is marked **operator-required** (information that exists only outside the repository) or **integrator TODO** (depends on integration, deployment or a work lane that had not reported). Nothing is filled in by guess. The field-by-field list is in `submission/OPERATOR-CHECKLIST.md`.

Two states exist at the time of writing and are kept apart throughout:

- **Deployed**: what https://somi-fiscal.vercel.app serves, built from product commit `01c5491d483c0cd045873a33ad36425d4edec622` (repository HEAD `9de366f454ebc58b65c4170b49d83fb0197d455a`).
- **Working tree**: uncommitted, undeployed changes of the current hardening pass, including regenerated model-evidence artifacts. Nothing in the working tree is a claim about the public product until it is integrated, tested and deployed.

## Event and team

| Field | Value |
|---|---|
| Hackathon / event name | **operator-required** — not recorded anywhere in the repository |
| Track or category | **operator-required** |
| Submission deadline and form URL | **operator-required** |
| Team name | **operator-required** |
| Team members and roles | **operator-required**. The only identity in the repository is the GitHub account `caiotheodoro`, owner of the remote |
| Contact e-mail | **operator-required** — deliberately not copied from git metadata |
| Video URL (public host) | **operator-required** — no video has been uploaded to a public host; see "Video" |
| Eligibility of pre-existing code | **operator-required** — the engine (`contabench`) predates this repository; check it against the event rules |
| Brand attribution | **operator-required** — see "Open decisions", item 1 |

## Links

| Item | Value | Checked |
|---|---|---|
| Production URL | https://somi-fiscal.vercel.app | HTTP 200, no login, 2026-11-30 13:31 UTC |
| Repository | https://github.com/caiotheodoro/somi-fiscal | HTTP 200 without credentials |
| License | Apache-2.0 (`LICENSE`) | file present |
| Engine reference | `caiotheodoro/contabench` @ `9a708df74f5916ffdaad70efc75fec8c1f17c503` | private: the public URL returns "not found"; three files vendored as audit reference |
| Receita reference | https://github.com/ReceitaFederal/calculadora-rtc-regime-regular @ `f1eebd7ce3157423b1a6aaca7dc1d6c3395452c4` | repository URL returns HTTP 200 |
| Provenance | `PROVENANCE.md`, `engine/VENDORED_PROVENANCE.json`, `public/data/artifact-manifest.json` | files present |
| Freeze evidence | `submission/FREEZE.md` (with addendum) | |
| Hash check | `python3 submission/verify_hashes.py` | Working tree against its own manifest: all match. Working tree against production: three files differ and one is not yet served, as expected before redeploy; see "Artifact hashes" |

## One-liner

A zero-login simulator of Brazil's 2025→2033 indirect-tax transition in which a deterministic law-as-code engine computes every amount, each row carries proof steps and coverage labels, and recorded language-model answers are shown against the engine as a replay, not as a model running now and not as confirmatory benchmark evidence.

**PT-BR:** Quem calcula é o motor; o modelo é só comparado com ele.

## Problem

Brazil's consumption-tax reform (EC 132/2023, LC 214/2025) replaces PIS/Cofins, ICMS, ISS and part of IPI's role with CBS, IBS and Imposto Seletivo over a multi-year transition. The answer depends on the transaction date: 2026 is a test year, 2027 starts CBS and Imposto Seletivo, 2029–2032 step down legacy taxes, and 2033 completes the transition.

General-purpose language models answer tax questions with high stated confidence, but the relevant law is date-sensitive and centavo arithmetic matters. A wrong rate or a wrong date changes the invoice.

## Solution

Somi Fiscal is an evidence browser over a small deterministic statutory core:

1. **Time machine:** choose one of five synthetic preset operations and move across 2025–2033.
2. **Proof per row:** rule identifier, legal citation, formula, inputs and output are displayed where the engine produced them. Where the engine produced no step, the interface says so.
3. **Coverage labels:** the interface separates arithmetic compared with Receita Federal's open-source calculator, the project's own legacy-tax model, estimated rates, hypothetical assumptions and out-of-scope rows.
4. **Recorded model-vs-engine replay:** recorded examples (twelve deployed; sixteen, annotated, in the working tree) compare closed-book and statute-conditioned model answers with the engine reference. No model is called when the page is used.
5. **Hypothetical Scenario Lab:** split-payment cash timing can be explored only as an explicit user-chosen scenario. LC 214/2025 arts. 31–35 provide for split payment, but implementation is gradual and depends on a joint CGIBS/Receita act. The page does not present it as in operation.
6. **Human review and export:** CSV export and sign-off framing state that a qualified professional must review any real decision.

## Architecture

```text
caiotheodoro/contabench @ 9a708df74f5916ffdaad70efc75fec8c1f17c503
        │  three source files vendored verbatim → engine/contabench_vendored/
        ▼
scripts/export_static_data.py   (run with the contabench virtualenv interpreter)
        ▼
public/data/*.json  (hashed in artifact-manifest.json)
        ▼
Next.js static export → Vercel production alias
```

`contabench` is the only tax engine. The browser does not recompute statutory tax. Scenario Lab arithmetic is cash-timing arithmetic only; it is not tax law and not a second tax engine. The static artifacts are the production floor: there is no server-side oracle and no fallback path that substitutes other numbers.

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

The receipt compares arithmetic given the rates supplied to both calculators. It does **not** validate future rates as law, legacy ICMS/ISS/PIS/Cofins/IPI, credit appropriation, Simples Nacional, ISS situs/withholding, export treatment or the art. 348 cash waiver. The receipt was produced upstream; it was not regenerated for this submission.

### Model evidence

Source: `public/data/eval-scorecard.json`, status `pilot_dev_val_only_not_test_frozen`. The sixteen rows and their values are the same in the deployed artifact and in the working tree; the working-tree artifact (schema 1.1.0) adds metric definitions, provenance fields and caveats.

Sixteen pilot rows cover three models, 110 items per row, development and calibration splits only. They are pipeline-shakedown evidence, not a frozen benchmark. The artifact carries two accuracy fields, and they are not the same thing:

- `centavo_accuracy` counts strict equality with the engine value, to the centavo. The working-tree artifact declares it the primary metric.
- `exact_accuracy` counts an answer as correct within R$ 0.05 of the engine value (upstream `ACCURACY_TOLERANCE_BRL`, defined in `contabench/src/contabench/eval/loss.py`). Despite its name it is the looser figure.

| Model | Arm | Rows | `centavo_accuracy` (strict) | `exact_accuracy` (±R$ 0.05) | Unparseable per row |
|---|---|---:|---:|---:|---:|
| `opencode-go/deepseek-v4.1-flash` | closed-book | 6 | 0.4273–0.4818 | 0.4727–0.5182 | 0–3 |
| `opencode-go/deepseek-v4.1-flash` | with statute text | 6 | 0.7545–0.8364 | 0.8818–0.9091 | 0 |
| `opencode-go/qwen3.8-flash` | closed-book | 1 | 0.3455 | 0.3455 | 0 |
| `opencode-go/qwen3.8-flash` | with statute text | 1 | 0.7091 | 0.7364 | 0 |
| `opencode-go/glm-5.3-flash` | closed-book | 1 | 0.2364 | 0.2455 | 51 |
| `opencode-go/glm-5.3-flash` | with statute text | 1 | 0.5091 | 0.5545 | 26 |

How to read it:

- The strict figure is lower in 15 of 16 rows, by up to 12.7 points (deepseek with statute text on `dev`: 0.7545 strict against 0.8818 with tolerance).
- **Deployed page:** the scorecard shows the tolerance figure under the label "acerto piloto" without stating the tolerance. That is a known defect of the deployed page. **Integrator TODO:** after the interface is switched to the strict figure with the tolerance figure labelled as such (reported as pending in `swarm/wiki2/artifact-eval-upgrade.md`, integration item 4) and deployed, delete this bullet.
- Unparseable output counts as wrong. The GLM rows partly measure output format and a token budget, not only tax reasoning; the token budget was not applied evenly across models (`evals/curation-notes.md`, "Token budget"; `evals/model-run-provenance.md`). Do not rank the three models from this table.
- **Run dates are not recorded.** No answer file, usage log or summary upstream carries a timestamp. The only bound is the author date of the upstream commits that touched the raw answer files: 2026-11-25 to 2026-11-27. Those are upper bounds on collection, not run dates, and the answer files were resumed across days (`evals/model-run-provenance.md`; `run_dates.status` is `not_recorded_upstream` in the working-tree artifacts).
- **Prompt hashes.** Each recorded answer carries the SHA-256 of system prompt, a zero byte, and the user prompt. In the deployed artifact only the closed-book hash can be recomputed by a reader with the system prompt in hand, and the system prompt is not shipped. The working tree adds `public/data/prompt-materials.json` (system prompt, statute-arm header, compiled statute context, hash recipe), pinned in the manifest under `supplementary_artifacts`; the artifact lane reports that all displayed hashes recompute from the two shipped files. **Operator-required:** that file publishes prompt scaffolding from the private upstream repository; confirm the owner's grant in `PROVENANCE.md` covers it before it ships.
- The model identifiers are quoted verbatim from the artifact. The model version behind each gateway alias is unknown.
- The test split was not tuned on or reported.

### Recorded replay

Source: `public/data/duel-replay.json`, status `real_recorded_replay_runs_not_live`, one model (`opencode-go/deepseek-v4.1-flash`), split `dev`. It is a replay of stored answers. Counts over displayed examples are not a benchmark score.

**Deployed (twelve examples, no annotations).** Known weaknesses: six examples depend on a credit-pooling premise attached to the rule identifier `LC214_ART47_SPLIT_PAYMENT_CREDIT`; two export-trajectory examples have an engine value of R$ 0.00 and show little; in `dev_T6_0008` the closed-book answer is empty because the call hit the token limit.

**Working tree (sixteen examples, schema 1.1.0, not deployed).** Selection follows a rule stated in the artifact and independent of outcomes: all ten pilot T6 items, the five dates of the first non-control trajectory, and one date of the first export control. Each example carries a tier and flags:

| Tier | Examples | Closed-book: strict / wrong / unparseable | With statute text: strict / within R$ 0.05 only / wrong |
|---|---:|---|---|
| `primary` | 9 | 1 / 8 / 0 | 7 / 1 / 1 |
| `contestable_premise` | 6 | 1 / 4 / 1 | 6 / 0 / 0 |
| `low_information` | 1 | 1 / 0 / 0 | 1 / 0 / 0 |

What the tiers mean, and what they do not:

- `contestable_premise` marks the six examples whose engine value depends on the benchmark's own hypothesis that one unsegregated prior-stage amount is netted against the operation's total debit. `validation/legal-credit-review.md` reads LC 214/2025 art. 47 § 1º I as requiring IBS and CBS credits to be appropriated separately, and concludes that the engine value on these rows is correct for the benchmark's declared target but is not the amount due tax by tax. In `dev_T6_0002` the closed-book answer of R$ 3,981.68 equals the ISS charged and is scored wrong only because the engine nets the credit against ISS. That example must not be presented as a model error.
- The flags are mechanical readings of engine output. `reviewed_by_tax_professional` is false on every example. No regulation or professional opinion was consulted.
- Split payment is not presented as in operation anywhere in the replay.

**Integrator TODO:** when the working-tree artifact is deployed, remove the "Deployed" paragraph. Before that, confirm the interface shows the tier and the note on `dev_T6_0002`; the duel interface and its unit tests were mid-change when this was written.

### Product verification

**Deployed tree**, recorded at freeze (`submission/FREEZE.md`) and repeated by the regrade (`swarm/wiki2/regrade-baseline.md`). This lane did not rerun the suites.

- `npm run validate`: typecheck, 559 unit tests in 14 files, compliance gates, static fallback checks and static production build — pass.
- End-to-end run against production: 32 passed, 3 skipped because the unfinished NF-e upload is intentionally hidden.
- Static fallback checks: 14 pass, 2 warnings, 0 failures.
- Release compliance: 0 errors, 88 warnings.

Re-checked by this lane on 2026-11-30:

- The production alias returns HTTP 200 with no login.
- The production HTML references Vercel deployment `dpl_2SDyvqbT4C1SuVoRiTFPCwGhhGP7`.
- Before the artifacts were regenerated, the manifest and all five artifacts served by production were byte-identical to the repository files.

**Working tree: not verified as a whole.** Other lanes report, for the tree in motion: five failing unit tests in `tests/unit/artifactSchemas.test.ts` that still pin the old artifact schema; a typecheck that fails because the untracked brand reference source under `swarm/brand/` is picked up by `tsconfig.json`; and release compliance failing on the same untracked directories (see "Open decisions", item 1). **Integrator TODO:** replace this paragraph with the final verifier's counts for the integrated tree: unit, end-to-end, static fallback, compliance, build.

### Measured elsewhere, or not measured

- **Dependency advisories.** Deployed tree: 2 production advisories (moderate, direct `next`; high, transitive `postcss`) and 8 in total with development dependencies (regrade). Working tree: `swarm/wiki2/dependency-upgrade.md` reports 0 advisories with and without development dependencies after upgrading `vitest` and `vite`, raising the `next` and `@playwright/test` floors and overriding `postcss`; build output sizes unchanged on a clean export of HEAD. Not deployed. **Integrator TODO:** confirm on the integrated tree.
- **Production latency, Lighthouse, interaction timing: not measured.** One warm request from the build machine is recorded in `swarm/wiki2/serverless-decision.md`; a single sample is not a latency figure. **Integrator TODO:** cite the performance lane's report if it exists.
- **Accessibility (axe / WCAG): not audited.** **Integrator TODO:** cite the accessibility lane's report if it exists.
- **Human tax or legal professional review: has not happened.** Legal wording was checked by machine against primary sources only. **Operator-required** if a reviewer is to be named.
- **Receita receipt: not regenerated** for this submission.

## Artifact hashes

### Deployed (served by https://somi-fiscal.vercel.app, manifest generated `2026-11-30T07:35:57Z`)

| File | SHA-256 |
|---|---|
| `artifact-manifest.json` | `21a0a433a2f3913b2905b75f7f92c5c31227378ac1a940fa7aeff6e6c4841191` |
| `presets.json` | `82d9d7c6c24a902ed89188fcd5825bc989dd2ee2700efe24bc62d5bc9958fc15` |
| `evidence.json` | `a7e1240eb52ec13217c9e9f907f96bb0c754978f61509d795005c6f3be5ef79e` |
| `eval-scorecard.json` | `ac719566263bd12015f6cd75be674462c59bee22833a5b52b8214e56b83a54ab` |
| `duel-replay.json` | `ac18257dc5fdc98dbbb5a19bbb0fd7ad271ded6770708f2dd7d1f3fd922a6e3e` |
| `scenario-vectors.json` | `b6c820e9139fbc1dd11ef99b229cea90e837e43ad64ec9e6cb5209658cf71e97` |

Fetched from production and hashed by this lane; these are the bytes a judge receives today.

### Working tree (regenerated, manifest generated `2026-11-30T13:36:24Z`, not deployed)

| File | SHA-256 | Against deployed |
|---|---|---|
| `artifact-manifest.json` | `195f85e8f27c1c0d86233532822a5c99c3729c3359ab87a32de59c6205ecad84` | changed; changes on every export because it carries a timestamp |
| `presets.json` | `82d9d7c6c24a902ed89188fcd5825bc989dd2ee2700efe24bc62d5bc9958fc15` | same |
| `evidence.json` | `a7e1240eb52ec13217c9e9f907f96bb0c754978f61509d795005c6f3be5ef79e` | same |
| `eval-scorecard.json` | `de4262c00006c26c942d7f9283cb823f4ac99197c8a57bb4f5e03ccece89c38e` | changed |
| `duel-replay.json` | `7ad8a1d986216e996c5d20637f3956357d78c95a1b50e41efd8bb75af14efdd6` | changed |
| `scenario-vectors.json` | `b6c820e9139fbc1dd11ef99b229cea90e837e43ad64ec9e6cb5209658cf71e97` | same |
| `prompt-materials.json` | `64dba5c283f201d80b24598ad648bcd718ee2263075a249a82c942d6d71faee8` | new; production returns "not found" for it |

Recomputed by this lane; every file matches the working-tree manifest, and the values equal those reported in `swarm/wiki2/artifact-eval-upgrade.md`. The tax rows (`presets.json`), the Receita evidence and the scenario vectors are untouched; only model-evidence artifacts changed.

**Integrator TODO:** the manifest hash above is stale as soon as the exporter runs again. After the final export, commit and deploy, run `python3 submission/verify_hashes.py`; when it prints `result: PASS`, replace both tables with its output and add a dated section to `submission/FREEZE.md`.

## Video

| Item | State |
|---|---|
| Narration script | `docs/video/final-demo-script.md`, written for 2:30–3:00, Portuguese |
| Recorded proof video | A 57-second silent screen recording of production exists (H.264, no audio track, sha256 `09d4b9e26b51895fa690c7f6582f36a9c658104864427e25e62ec60439a448fa`). It is on the build machine only; it is not in the repository and not on a public host |
| Narrated submission video | **Does not exist** at the time of writing. **Integrator TODO:** link the video lane's output if it produces one, and state plainly whether the voice is a person or synthetic |
| Public video URL | **operator-required** |

## Limitations

- Simulation only; not tax, accounting or legal advice. No human tax professional has reviewed it.
- Five synthetic presets, not arbitrary operations.
- Post-2026 reference rates are estimates. The 8.8% / 11.8% / 5.9% values are engine inputs, not settled statutory rates.
- The 2029–2032 IBS ramp in the engine is a model assumption layered on the statutory legacy step-down.
- Imposto Seletivo preset rates are hypothetical; they are not rates enacted by LC 214/2025.
- `net_cash_payable_brl` is displayed as gross debit before credits because recoverable credits are zero in all 45 generated rows.
- Two engine presentation caveats are labelled in the interface: an IPI proof-node gap on `industria-moveis` 2025/2026 and a R$ 0.01 independently-rounded total mismatch on `bebida-acucarada` 2025/2026.
- The Scenario Lab cross-check has one half-centavo tie (`scenario-vector-4`) on which half-even and half-up rounding differ by one centavo. Half-even is a choice of the lab, not a legal rounding rule. The deployed page does not say so on screen; a working-tree change that does is reported in `swarm/wiki2/scenario-rounding.md`.
- The upstream engine repository is private and the pinned commit has no LICENSE file. A judge cannot rerun the exporter or the Receita comparison. The vendored files are an audit reference, not a runnable engine distribution; the owner's redistribution statement is in `PROVENANCE.md`.
- Model evidence is pilot-only, on development and calibration splits, without recorded run dates. Six of the sixteen working-tree replay examples rest on a contestable credit premise.
- NF-e upload is not shown in production. Its parser was hardened further in the working tree, and the owning lane still recommends keeping it hidden: no engine path exists behind an uploaded note and the browser checks of its threat model were not run (`swarm/wiki2/nfe-completion.md`).
- Export is CSV. An xlsx writer exists in the working tree but is not wired into the interface and no file was opened in a spreadsheet application (`validation/xlsx-decision.md`); xlsx is not claimed.
- A server-side oracle and a request-time model comparison were considered and cut by decision (`validation/serverless-decision.md`); nothing of that kind is deployed.

## Open decisions

1. **Brand attribution versus the repository's own data policy.** `PROVENANCE.md` states that the repository contains no marks of the parent brand, and the `private-marks` compliance gate (`scripts/compliance/config.json`, first pattern) fails on that word at error level. In the current working tree `python3 scripts/compliance/run_all.py --release` fails. Almost all of its errors come from that gate (the parent-brand word, plus one CNPJ finding) under the untracked `swarm/brand/`, `swarm/wiki2/` and `swarm/somi_regrade_swarm.py`; one is a stylesheet comment under `src/modules/duel/`, and one is the artifact gate not yet recognising `prompt-materials.json` under `supplementary_artifacts`. A rebrand that puts the parent brand's name in shipped copy contradicts the policy and fails `npm run validate` until the operator decides: either the policy and gate are changed on purpose (with a dated note in `PROVENANCE.md`), or the product ships under the Somi name and mark only and the brand reference material stays out of the committed tree. This document names only "Somi Fiscal".
2. **Upstream visibility.** Making `contabench` public, or adding a LICENSE to it, is an owner decision and is not reversible once judges have cloned it.
3. **Human review.** Whether a tax professional signs off before submission.

## Three-minute demo path

1. Open https://somi-fiscal.vercel.app with no login.
2. Sweep 2025→2033 for `Indústria de móveis — venda B2B` and compare how the composition changes.
3. Open proof and citations and the coverage labels, including the proof-gap note.
4. Open the recorded replay and compare model output with the engine reference.
5. Open evidence: Receita receipt counts, negative control and not-covered list.
6. Export CSV.
7. Open Scenario Lab only after reading its hypothetical-only warning.
