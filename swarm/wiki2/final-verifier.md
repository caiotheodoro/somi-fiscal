# final-verifier — independent check of the integrated working tree

Verifier lane, 2026-11-30 14:32–14:45 UTC (VM clock). Read-only on product code; wrote only this file. No commit, install, deploy, branch switch, deletion or upstream change. "Parent brand" stands for the company name, which the repo's `private-marks` gate flags at error level in every scanned file.

Tree checked: `main` at `9de366f` plus all lanes' uncommitted edits (78 `git status` entries). No file outside `swarm/wiki2/` changed between the three conference reports (14:29–14:31) and these checks, so this is the state they describe.

## Verdict

**Not shippable as it stands; the evidence is sound, the gates are red.** Nothing in the rendered page was found to be false. One sentence in a public artifact asserts an unverified legal fact, `npm run validate` and the e2e run both fail, and CI runs both. Five owner decisions block the single final export and deploy. The three conference reports (`conf-evidence`, `conf-brand`, `conf-scope`) were re-measured and hold; this report confirms them, adds what they did not run, and gives one ordered checklist.

## 1. Verified here (re-run, not copied)

| # | Check | Result |
|---|---|---|
| F1 | `npx tsc --noEmit --incremental false` | 22 errors, all under `swarm/brand/somi-lp/**`; 0 elsewhere |
| F2 | `npx vitest run` | 16 files; 611 pass, **5 fail**, all in `tests/unit/artifactSchemas.test.ts` (key sets and version of the 1.1.0 artifacts) |
| F3 | `python3 scripts/compliance/run_all.py --json` | **exit 1.** Errors: private mark 231 (`swarm/brand` 169, `swarm/wiki2` 28, `docs/BRAND.md` 19, `swarm/somi_regrade_swarm.py` 13, `src/modules/duel/duel.module.css:2` 1, `tsconfig.tsbuildinfo` 1); CNPJ outside the synthetic block 1 (`swarm/brand`); `artifact.unlisted` 1 (`prompt-materials.json`) |
| F4 | `python3 scripts/compliance/test_gates.py` | 24 tests, **1 failure** (`artifact.unlisted` on an unplanted copy), 1 skipped |
| F5 | `static_fallback_check.py` | 14 pass, 3 warn, 0 fail; gzip 34,687 B of 40,000 |
| F6 | `npm audit --omit=dev` and `npm audit` | **0 vulnerabilities** in both. `next` 15.5.29, `vitest` 5.1.2, `vite` 7.3.8, `postcss` 8.5.34 (override). `npm ls --all` exits 0 |
| F7 | Engines against CI | `vitest` 5.1.2 needs Node `^22.12.0`; CI pins `node-version: 22` (floating), so it resolves to a current 22.x. Local Node is 22.12.0 |
| F8 | Exporter reproducibility | Ran `/home/ubuntu/repos/contabench/.venv/bin/python scripts/export_static_data.py` in an isolated copy (`/tmp/fv-copy`, no `swarm/`). The six data files are **byte-identical** to the working tree; the manifest differs only in `generated_at_utc`. contabench stayed at `9a708df` with the same three untracked files before and after |
| F9 | Prompt hashes | 32 of 32 `prompt_sha256` in `duel-replay.json` recomputed from `prompt-materials.json` + `prompt_pt` with my own script; system-prompt hash also matches |
| F10 | Scorecard | 16 rows, `n_items` 110 each, `primary_metric = centavo_accuracy`, strict ≤ tolerance in 16 of 16, tolerance `0.05` in all, `run_date` null in all; raw-file commit bounds 2026-11-25 to 2026-11-27 |
| F11 | Duel artifact | schema 1.1.0; 16 examples (9 primary, 6 contestable premise, 1 low information); displayed tally closed-book 3 exact / 12 wrong / 1 unparseable, statute text 14 exact / 1 within tolerance / 1 wrong |
| F12 | `next build` in the isolated copy | passes; `/` 70.3 kB, first load **173 kB** (baseline 150 kB) |
| F13 | Playwright on that build (own server, port 47733, all three specs) | **40 pass, 3 skipped, 2 fail.** Both failures: `accessibility.spec.ts:709`, 320 px and 200 % zoom, "scrollable areas with no keyboard access" on the duel count table ("Contagem por braço") |
| F14 | Production now | HTTP 200, same etag as the performance lane recorded. `presets`, `evidence`, `scenario-vectors` equal the tree; `duel-replay` and `eval-scorecard` differ; `/data/prompt-materials.json` is 404. Served HTML still says "acerto piloto" and "abrir simulador" |
| F15 | Upstream visibility | `github.com/caiotheodoro/contabench` 404 unauthenticated; `somi-fiscal` 200 |
| F16 | Rendered text of the built page (1,181 text nodes) | no exclamation mark; no parent-brand word; no "Lighthouse", "WCAG", "xlsx", "NF-e", "tempo real"; "ao vivo" only as "Gravado, não ao vivo" |
| F17 | Scope cuts hold in source | no `fetch`/XHR/WebSocket call in `src/` outside tests; no `api/` directory; `output: "export"`; NF-e imported by nothing outside its module; `xlsx.ts` imported only by its test |
| F18 | Brand | `#ff3333` appears only in `--red` (`globals.css:23`), the icon and a comment. The only gradient is the primary button (`globals.css:160`). No `@keyframes`. `uppercase` only in files nothing imports (`modules/design/components.css`, `components/evidence/evidence.module.css`). No font or archive file outside `swarm/` |
| F19 | Video | `docs/video/final-assets/media/*.narrated.mp4` exists, sha256 `53cec7ca…`, 179.334 s, git-ignored. Matches the lane report. Not watched |

## 2. False, unverified or unsafe: by lane

**False or unsupported statements that would ship**

1. **`artifact-eval-upgrade`: "O split payment não está em operação"** appears 6 times in `public/data/duel-replay.json` (source `scripts/export_static_data.py:481`). No lane verified it. It is the mirror image of the forbidden in-force claim. Must be reworded before the final export.
2. **`artifact-eval-upgrade`: `dev_T6_0002` is counted as a model error without the needed note.** The closed-book answer is `3981.68`, equal to `legacy_tax_brl`; truth is `0.00` only because a R$ 6.760,00 credit is netted against legacy tax and floored. The note set does not say so.
3. **`artifact-eval-upgrade`: money in notes is `R$ 6760.00`** (16 occurrences), not pt-BR format.
4. **`core-rebrand` / `time-machine-rebrand`: one field, two meanings.** `net_cash_payable_brl` is "Saldo: débitos menos créditos" in `ProductApp.tsx:299` and "Débito bruto (sem créditos)" in `TimeMachine.tsx:61`, `selectors.ts:38`, `csv.ts:32`. Recomputed over 45 rows: credit is `0.00` everywhere, and in four 2026 rows the field is lower than total highlighted tax, so "débito bruto" is wrong there. The hero uses a 2027 row, where the sum holds.

**Stale after other lanes finished** (true when written, false now)

5. `submission/OPERATOR-CHECKLIST.md:43` (I9) and `submission/submission-draft.md:205` say no narrated video exists. One does (F19).
6. `submission/submission-draft.md:147–150` and `submission/FREEZE.md:24–26` quote 559 tests, 32 e2e, 88 warnings, 150 kB. Those describe `dpl_2SDy…`, not this tree. The draft labels them as the deployed state; keep that label until section E below is done.
7. `submission/submission-draft.md:164` says accessibility was not audited; `validation/accessibility-final.md` exists (programmatic, old palette).
8. `validation/performance-final.md` and `validation/accessibility-final.md` measure the old deployment and old colours. Both say so. Neither may be quoted for the rebranded build.
9. Video narration beat b21 ("a coluna de acerto tolera até cinco centavos") is false for the new first column; the video shows 12 examples and the dark interface.

**Unsafe to integrate without care**

10. `swarm/brand/` is untracked and **not ignored**: private landing-page source, `Satoshi-Variable.ttf`, three archives. A broad `git add` would publish it.
11. `public/brand/` (17 files, served publicly, referenced by nothing) ships the mark files while `PROVENANCE.md:15` says no parent-brand marks.
12. `public/data/prompt-materials.json` publishes prompt scaffolding from the private upstream; the written grant (`PROVENANCE.md:11`) covers three engine files only.
13. `contabench-license` created untracked `LICENSE` and `NOTICE` in the contabench checkout (13:46 UTC). No tracked file changed and HEAD did not move, but `git add -A` there would stage them and move the pin. `uv.lock` predates the swarm (06:49).

**Checked and found sound**

- `dependency-upgrade`: audit is clean, the suite runs (F2, F6).
- `model-provenance-research`, `artifact-eval-upgrade`: metric definitions, run-date wording and hash recipe are exact (F9–F11).
- `performance-measurement`, `accessibility-audit`, `video-production`, `xlsx-decision`, `serverless-decision`, `nfe-completion`, `legal-credit-review`: each states its own limits; I found no overclaim. Their numbers were not re-measured here.
- `conf-brand` facts 2, 4, 10, 13 and drifts B2, B4, B5 re-read in source and confirmed.

## 3. Integration checklist, in order

Steps marked **(owner)** need a decision first; see section 4.

**A. Before the export**
1. **(owner)** Decide the contabench pin: export against `9a708df` (recommended), or commit the licence upstream first and re-pin everything. Do not mix.
2. **(owner)** Decide whether `prompt-materials.json` ships. If not, remove it from the exporter and drop the "hashes recomputable" wording.
3. `scripts/export_static_data.py:481`: replace with "Esta revisão não confirmou se o split payment está em operação. O exemplo não depende disso, apenas do dado hipotético de extinção do débito."
4. Same file: when `closed_book.predicted_tax_brl == ground_truth.legacy_tax_brl` and `zero_truth_from_credit_floor` is set, add a flag and the note that the answer equals the legacy tax charged and should not be read as evidence of model error.
5. Same file: `dev_T6_0008` art. 48 conditional paragraph (`validation/legal-credit-review.md` §5.2); pt-BR money in notes; engine path at line 20 from an environment variable.
6. Export once from the repo root with the contabench venv python. Expect only `duel-replay.json` and the manifest to change (inference from F8; confirm with `sha256sum`).

**B. Gates**
7. `tests/unit/artifactSchemas.test.ts`: schema 1.1.0 key sets, signed `error_brl`, strict ≤ tolerance, 32-hash recompute.
8. Teach `supplementary_artifacts` to `scripts/compliance/check_provenance.py` and `static_fallback_check.py`; keep `artifacts` at five. Clears F3's `artifact.unlisted` and F4.
9. `tsconfig.json` `exclude`: add `swarm`. `.gitignore`: add `swarm/brand/`.
10. **(owner)** Private-mark policy. Minimum without weakening the gate: reword `src/modules/duel/duel.module.css:2`, keep the parent-brand word out of `docs/BRAND.md`, do not commit `swarm/wiki2` or `swarm/somi_regrade_swarm.py` as they are (41 hits), add a `PROVENANCE.md` line on the Somi mark.
11. **(owner)** `public/brand/`: wire it or leave it out of the deploy.

**C. Interface**
12. Duel count-table wrapper: `role="region"`, `aria-label`, `tabIndex={0}` (F13).
13. One label for `net_cash_payable_brl` in `ProductApp.tsx`, `TimeMachine.tsx`, `selectors.ts`, `csv.ts`, `xlsx.ts`. A CSV header change needs `tests/e2e/golden-path.spec.ts` checked.
14. Scorecard note: add the artifact's second caveat (prompts and gold revised upstream after these answers were read).
15. Show the new `dev_T6_0002` flag; human label beside `LC214_ART47_SPLIT_PAYMENT_CREDIT`.
16. Optional brand drifts from `conf-brand` B1–B6 (heading weight 500, lockup ink `#111111`, 12 px floor, no `width` transition, 3 px focus offset, "motor" not "engine"). Re-run the accessibility spec after B5.

**D. Documents, after the export**
17. `python3 scripts/compliance/gen_provenance.py`; extend the grant if step 2 is yes.
18. Fix items 5–7 of section 2; refresh `evals/curation-notes.md` and `validation/evidence-audit.md` (hashes, 16 examples, six art. 47 rows); rewrite absolute paths in the four `validation/` and `evals/` files flagged by the gate.

**E. Prove, deploy, re-measure**
19. `npm run validate` green, then `npm run test:e2e` with 0 failures. Stage by explicit path.
20. Deploy; `python3 submission/verify_hashes.py` without `--offline` must pass.
21. Re-run performance and the accessibility probes on the new deployment before quoting either. 173 kB first load is unexplained.
22. Update `docs/video/final-assets/pipeline/script.json` (b02, b16, b17, b21), re-record, and have one person watch it. State the synthetic voice wherever it is linked.
23. Collapse the submission draft to one state; fill the event fields.

## 4. Decisions for the owner

1. Ship the Somi mark, and how to square that with `PROVENANCE.md:15` and the gate (O9).
2. Publish `prompt-materials.json` (O14). Cannot be undone once deployed.
3. contabench: keep private with the stated limitation, or commit the draft licence and re-pin (O10).
4. Satoshi: name-only stack (today; visitors see the system sans) or self-host at deploy. Never commit the font.
5. `public/brand/`: ship or drop.
6. Video: re-record against the new deployment, or submit the existing take labelled as the old deployment.
7. Human tax or legal review: none happened; `reviewed_by_tax_professional` is false throughout.
8. Event name, track, team, contact, video URL (O1–O8, O13): not in either repository.

## 5. Claims that must not be made yet

- "Validate passes", "CI green", "hashes match production", any test count for this tree.
- Any performance, Lighthouse or WCAG statement about the rebranded build.
- Any run date; that split payment is or is not in operation; post-2026 rates as law.
- "Exact" for the ±R$ 0,05 metric; a model ranking; the 16-example tally as a benchmark score.
- xlsx export, NF-e upload, live model calls, human legal review, a human-narrated video.

## 6. Inferences

- CI on a clean checkout would not see `swarm/brand` (untracked), so its tsc errors and 170 of the mark errors are local only. The 5 unit failures, `artifact.unlisted`, the `duel.module.css` hit, `docs/BRAND.md` if committed, and the 2 e2e failures would fail CI. Not run in CI.
- Step 6 changes only two hashes: inferred from F8 and the edits touching replay notes only.
- `npm ci` succeeds with the new lockfile: inferred from `npm ls --all` exit 0; `npm ci` was not run (no installs in this lane).

## 7. Not done

- No legal reading was re-verified; the hero sentence on 2027 and the scenario-lab sentence on the joint act rest on `docs/legal/claim-matrix.md` and the legal lane.
- Contrast ratios, screenshots and the 390 px layout were not re-measured; `conf-brand` did the rendered probe.
- The video was not watched or listened to. Upstream raw runs were not re-scored.
- Left in place: `/tmp/fv-copy` (isolated build and export copy), `/tmp/fv-compliance.json`. The test server on port 47733 ends itself after 10 minutes.
