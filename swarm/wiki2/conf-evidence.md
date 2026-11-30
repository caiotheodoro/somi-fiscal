# conf-evidence — reconciliation of artifact, model and legal evidence

Conference lane. Read all 24 `swarm/wiki2/*.md` reports plus `validation/legal-credit-review.md` §9. Wrote only this file. No product file, artifact, commit, install or server touched. Checks below were read-only runs in the shared working tree on `main` at `9de366f` plus other lanes' uncommitted edits, about 14:28–14:35 VM clock on 2026-11-30. "Parent brand" is written instead of the name so this file adds no private-mark finding.

## 1. Verified by this lane (re-measured, not copied)

| # | Fact | How |
|---|---|---|
| V1 | Working-tree artifact hashes: duel `7ad8a1d9…14efdd6`, scorecard `de4262c0…ce89c38e`, prompt-materials `64dba5c2…71faee8`, manifest `195f85e8…05ecad84`; presets `82d9d7c6…`, evidence `a7e1240e…`, vectors `b6c820e9…` unchanged from production | `sha256sum public/data/*.json`; `python3 submission/verify_hashes.py --offline` → PASS (7 files) |
| V2 | Prompt hashes are recomputable from shipped files alone: 32 of 32 `prompt_sha256` in `duel-replay.json` equal `sha256(system_prompt + U+0000 + user_prompt)` built from `prompt-materials.json`; system-prompt and context hashes self-consistent | independent stdlib script, this lane |
| V3 | Scorecard: 16 rows, `primary_metric = centavo_accuracy`, strict ≤ tolerance in 16 of 16; duel run (`dev`) 0.4636 / 0.5182 closed-book, 0.7545 / 0.8818 statute text, n = 110 each | read from `eval-scorecard.json` |
| V4 | Duel artifact: schema 1.1.0, 16 examples (9 `primary`, 6 `contestable_premise`, 1 `low_information`), `run_dates.status = not_recorded_upstream`, displayed tally closed-book 3 exact / 12 wrong / 1 unparseable, statute text 14 / 1 near miss / 1 wrong | read from `duel-replay.json` |
| V5 | All six art. 47 rows still carry the sentence "O split payment não está em operação; …" | artifact `curation.notes_pt`; source `scripts/export_static_data.py:481` |
| V6 | `dev_T6_0002` note does not say the closed-book answer equals the ISS charged; that answer is inside the 12 "wrong" of V4 | artifact |
| V7 | Notes print amounts as `R$ 6760.00` (dot decimal) | artifact |
| V8 | `npx vitest run`: 16 files, 611 pass, 5 fail, all 5 in `tests/unit/artifactSchemas.test.ts` (key sets and schema version of the regenerated artifacts). The `.tsx` import failure reported by scenario-rounding and proof-scenario-rebrand no longer occurs (vite pinned to 7 by dependency-upgrade) | run in repo root |
| V9 | `npx tsc --noEmit`: 0 errors outside `swarm/`; 22 under `swarm/brand/somi-lp/**` (`tsconfig.json` includes `**/*.ts`, excludes only `node_modules`) | run in repo root |
| V10 | `scripts/compliance/run_all.py`: fails. Errors: private-mark 229 (`swarm/brand` 169, `swarm/wiki2` 26, `docs/BRAND.md` 19, `swarm/somi_regrade_swarm.py` 13, `src/modules/duel/duel.module.css:2` 1, `tsconfig.tsbuildinfo` 1), `identity.cnpj-outside-synthetic-block` 1 (`swarm/brand`), `artifact.unlisted` 1 (`public/data/prompt-materials.json`) | `/tmp/conf-ev-compliance.json` |
| V11 | `static_fallback_check.py`: 14 pass, 3 warn, 0 fail; gzip total 34,687 B of 40,000. Warnings: `manifest.unlisted` (prompt-materials), `scenario.rounding_tie`, `source.runtime_network` (a test file, `src/modules/nfe/__tests__/nfe.test.ts:503`) | run |
| V12 | `ProductApp.tsx:185–220` now shows "Acerto ao centavo" first, the tolerance column labelled from the artifact, and the run-date-not-recorded note | read |
| V13 | Same field, two labels: `net_cash_payable_brl` is "Saldo: débitos menos créditos" in `ProductApp.tsx:299` and "Débito bruto (sem créditos)" in `time-machine/selectors.ts:39`, `TimeMachine.tsx:61,196,239`, `ComparisonTable.tsx:49`. `recoverable_credit_brl` is `0.00` in all 45 preset rows; net ≠ highlighted in 4 rows (every 2026 row with non-zero CBS/IBS: the 2026 test amounts are highlighted but not payable) | script over `presets.json` |
| V14 | `PROVENANCE.md:43–44` and the generated inventory still list the old duel/scorecard hashes; `PROVENANCE.md:11` grants three engine files only; `:15` forbids parent-brand marks | read |
| V15 | Stale evidence text: `validation/evidence-audit.md:43–44,72,98` (old hashes, 12 examples), `docs/video/final-assets/narration.pt-BR.md` b21 ("a coluna de acerto tolera até cinco centavos"), `claims-and-sources.md:26` | grep |

Not re-measured here: production state, `next build`, e2e, axe, performance, the legal reading itself, upstream raw runs. Those rest on the owning lanes' reports.

## 2. Reconciled findings (where reports disagreed or overlapped)

1. **Count of art. 47 rows.** Baseline says five; legal-credit-review, submission-completion and the artifact agree on six (`dev_T6_0001/2/3/5/8/9`). Use six everywhere.
2. **"Split payment is not in operation."** artifact-eval-upgrade lists this sentence as a kept caveat; legal-credit-review says no lane verified it (CGIBS/RFB acts not found, art. 48 turns on "implementada"). The swarm rule bars the in-force claim; the opposite claim is equally unverified. Resolution: the artifact must assert neither (instruction A1). `src/modules/duel/copy.ts:79,171` ("premissa do cenário, não split payment em operação") describes the example, not the world, and can stay; rewording to "não afirma que o split payment esteja em operação" would remove the ambiguity.
3. **Metric.** model-provenance, artifact-eval-upgrade, core-rebrand, duel-ui-upgrade and submission-completion agree: strict centavo is primary, `exact_accuracy` is ±R$ 0,05. Working tree is consistent (V3, V12). Production and the narrated video are not.
4. **Run dates.** All lanes agree none exist. Supportable wording: "collected no later than 27/11/2026 (last commit of the raw files); per-answer times not recorded". `ProductApp.tsx` and the duel panel already use the bound, labelled as a commit date. Nothing may print a run date.
5. **Prompt reproducibility.** Closed for the 16 displayed examples (V2). Open by design for the other 15 scorecard rows (no per-item prompts shipped) and for what the provider actually received; both limits are in `prompt-materials.json` `limits` and shown by the duel panel.
6. **Vitest JSX failure.** Reported by two lanes, resolved by the vite 7 pin (V8). No `vitest.config.ts` change needed.
7. **Gold versus law.** artifact-eval-upgrade (mechanical) and legal-credit-review (statute text) agree: the benchmark target nets one unsegregated prior-stage amount against legacy + CBS + IBS + IS with a zero floor; art. 47 § 1º I requires separate IBS and CBS appropriation. The gold is right for the benchmark's declared target and is not the amount due tax by tax. Neither lane had human review.
8. **Brand tokens.** brand-asset-integration ships `--somi-rule #e0e0d8` / `--somi-muted #666660`; the cockpit uses `#e3e3d2` / `#62635a`. Both pass AA for text per three lanes' computed ratios. Not an evidence risk; noted so nobody quotes one set of contrast figures for the other.

## 3. Exact integration instructions, in order

### A. Artifact truth fixes (`scripts/export_static_data.py`, then one export)

- **A1.** Line 481 note, all six art. 47 rows. Replace "O split payment não está em operação; o exemplo não depende de ele estar em vigor, apenas do dado hipotético de extinção do débito." with "Esta revisão não confirmou se o split payment está em operação. O exemplo não depende disso, apenas do dado hipotético de extinção do débito."
- **A2.** `dev_T6_0002`: append "A resposta do modelo sem o texto legal é igual ao ISS da operação e foi contada como erro pela regra do benchmark. Não use este exemplo como evidência de erro do modelo." Emit it by rule, not by task id: when `closed_book.predicted_tax_brl == ground_truth.legacy_tax_brl` and the flag `zero_truth_from_credit_floor` is set. Add a flag for it so the panel can mark the row.
- **A3.** `dev_T6_0008`: append the art. 48 paragraph from `validation/legal-credit-review.md` §5.2 (the denial is conditional: art. 48 waives the extinguishment requirement while neither split payment nor collection by the purchaser has been implemented).
- **A4.** Format note amounts as pt-BR money (`R$ 6.760,00`) in the exporter.
- **A5.** Line 20 hardcodes the engine path (`private.absolute-path` warning). Read an environment variable with `../contabench` as default.
- **A6.** Regenerate once, from the repo root: `/home/ubuntu/repos/contabench/.venv/bin/python scripts/export_static_data.py`. Expect duel and manifest hashes to change; scorecard, presets, evidence, vectors and prompt-materials should not. The exporter's own gates (tolerance 0.05, strict ≤ tolerance, 32 of 32 hash rebuild) must pass; do not relax them.
- **A7.** Before A6, decide the upstream pin. If the draft `LICENSE`/`NOTICE` in contabench are committed first, HEAD moves and the exporter stamps the new SHA into every artifact, `engine/VENDORED_PROVENANCE.json` and the release contract must follow, and all five hashes change. Either commit upstream first and re-pin deliberately, or export against `9a708df` and leave the licence commit for later. Do not mix.

### B. Gates and tests that must follow the artifacts

- **B1.** `tests/unit/artifactSchemas.test.ts`: schema `1.1.0` for scorecard and duel; add the new top-level, row, example (`curation`) and side keys (ten new side fields); compare `error_brl` signed (`dev_TRAJ_0001_2025` closed-book is `-12.37`). Add: `primary_metric`, strict ≤ tolerance per row, `supplementary_artifacts` hash, and the 32-hash recompute from `prompt-materials.json`.
- **B2.** Teach `supplementary_artifacts` to `scripts/compliance/check_provenance.py` (clears `artifact.unlisted` and the one `test_gates.py` failure) and to `static_fallback_check.py` (clears `manifest.unlisted`). Keep `artifacts` at exactly five.
- **B3.** `static_fallback_check.py` `scenario.rounding_tie` message describes the old float code. Reword to say the tie is disclosed on screen; keep vector 4.
- **B4.** `src/lib/types.ts`: declare the 1.1.0 fields so `ProductApp.tsx` (`ScoreRow`) and `duel/provenance.ts` stop casting. Optional for correctness, wanted for drift detection.
- **B5.** `tsconfig.json`: add `swarm` to `exclude` (V9). `.gitignore`: add `swarm/brand/` (private landing-page source, a Satoshi TTF, three archives; untracked and not ignored today).
- **B6.** Private-mark gate (V10): remove the word from `src/modules/duel/duel.module.css:2`; keep `swarm/brand/` untracked; decide for `docs/BRAND.md` (19 hits) and `swarm/wiki2`, `swarm/somi_regrade_swarm.py`: either exclude discussion roots from the mark gate or change `scripts/compliance/config.json` and `PROVENANCE.md:15` together, with a dated reason. Do not allowlist silently.
- **B7.** `public/brand/tokens/somi-tokens.json`: delete (with its `SHA256SUMS` and README rows) or accept the `artifact.outside-data-dir` warning.

### C. Interface

- **C1.** Duel panel: after A2, show the new flag on `dev_T6_0002`; keep the per-tier count table. Add `tabIndex={0}`, role and name to the count-table scroll wrapper ("Contagem por braço"): two `accessibility.spec.ts:709` failures per core-rebrand.
- **C2.** One label for `net_cash_payable_brl` (V13). The engine nets a credit that is zero in every preset, and in 2026 excludes the unpaid test amounts. Suggested: "Valor a recolher calculado pelo motor (crédito informado: R$ 0,00)" in both places; the hero ficha must not imply total debits minus credits equals the balance for 2026 rows (it uses 2027 today, where it holds).
- **C3.** Scorecard note: add artifact `caveats[1]` in pt-BR (prompts and gold were revised upstream after these answers were read, contabench D008–D017). It is in the artifact and not on screen; without it "piloto" understates the contamination.
- **C4.** Proof steps still show the raw id `LC214_ART47_SPLIT_PAYMENT_CREDIT` with citation "art. 47 & arts. 31–35". Use the human label from `validation/legal-credit-review.md` §5.1 next to the id.
- **C5.** Do not wire xlsx or NF-e. Do not mount the brand's agent-state animation (thinking/working states read as live model activity).

### D. Documents (after A6, with final hashes)

- **D1.** `python3 scripts/compliance/gen_provenance.py` to refresh the generated inventory in `PROVENANCE.md`; extend the hand-written grant at `:11` to cover the prompt scaffolding in `prompt-materials.json` if the owner agrees (operator decision O14); add a line on the Somi mark if it ships.
- **D2.** Refresh or mark superseded: `evals/curation-notes.md`, `validation/evidence-audit.md` (hashes, 12 → 16, selection rule), `submission/submission-draft.md` (collapse deployed versus working tree after deploy; six art. 47 rows), `submission/FREEZE.md` addendum, `docs/video/final-demo-script.md`, `validation/performance-plan.md` §2. Rewrite absolute paths in `validation/evidence-audit.md`, `validation/contabench-auditability.md`, `validation/performance-final.md`, `evals/model-run-provenance.md:260` to repository-relative.
- **D3.** Retire `docs/video/check_script_c_claims.py` (checks a retired script, exits 1).
- **D4.** Regrade P2-15 closes as "cut by decision" (`validation/serverless-decision.md`); `tests/e2e/chaos.spec.ts` `/api` cases are not fallback evidence.

### E. Deploy and re-measure

1. `npm run validate`, then e2e including `tests/e2e/accessibility.spec.ts` on the rebuilt `out/`.
2. Deploy; `python3 submission/verify_hashes.py` without `--offline` must pass (it fails today by design: 3 mismatches, 1 missing).
3. Re-run performance (first load grew 150 → 173 kB in core-rebrand's copy build; cause unverified) and accessibility on the new deployment before quoting either.
4. Re-record the video: it shows the old UI, 12 examples, and b21 becomes false once the first column is centavo-exact. Update `pipeline/script.json` strings ("Abrir simulador", b21, b16/b17).

## 4. Remaining P0 truth risks

| # | Risk | State | Closes when |
|---|---|---|---|
| P0-1 | Artifact asserts an unverified legal fact ("split payment não está em operação"), six rows | open in working tree (V5) | A1 + A6 |
| P0-2 | `dev_T6_0002` presents a statute-defensible answer (the ISS charged) as a model error and counts it among 12 "wrong" | flagged contestable, specific note missing (V6) | A2 + C1 |
| P0-3 | Production still shows tolerance accuracy as "acerto piloto", 12 unannotated examples, old hashes | open until redeploy | E |
| P0-4 | Narrated video states figures and a column meaning that will not match the redeployed product; synthetic voice never reviewed by a person | open | E4 or submit the video labelled as recorded on deployment `dpl_2SDyvqbT…` |
| P0-5 | Full-pool scorecard (n = 110) and the 60-item pool tally include items built on the contestable credit premise; they cannot be separated from shipped data, and upstream revised prompts and gold after reading answers | caveat exists in artifact, not on screen | C3; a true fix is an upstream contabench change that alters gold and invalidates recorded answers |
| P0-6 | Gates fail (229 mark errors, 1 unlisted artifact, 5 unit failures, 22 tsc errors under `swarm/`); "validate passes" cannot be claimed for this tree | open (V8–V10) | B1, B2, B5, B6 |
| P0-7 | No human tax or legal review of any copy, annotation or the art. 47/48 reading; `reviewed_by_tax_professional` is false throughout | cannot be closed by agents | operator; keep the flag and the "não é parecer" lines |
| P0-8 | Engine not auditable by judges: contabench private (404), pinned commit has no licence; draft licence files exist untracked upstream | operator decision | A7 plus visibility decision |
| P0-9 | `prompt-materials.json` publishes private-repo prompt scaffolding outside the written grant | operator decision O14 | D1 |
| P0-10 | Run dates: only commit bounds 25–27/11/2026 exist | disclosed, permanent | never; keep wording of §2.4 |

Lower severity, still truth-relevant: label mismatch on `net_cash_payable_brl` (C2); `DUPLICATE_ELEMENT` and 13-digit rules in NF-e rest on recollection, not the XSD (feature hidden); xlsx never opened in a spreadsheet application; no Lighthouse score exists; performance and accessibility figures are tied to the old deployment and palette; Satoshi is not shipped and must not be committed (licence §02, non-lawyer reading); the hero sentence on 2027 is supported by ADCT art. 126 per `docs/legal/claim-matrix.md` A1, machine-reviewed only.

## 5. Claims that must not appear after integration

- Any run date; any statement that split payment is or is not in operation; post-2026 rates as law; Receita "confirms" 2027–2033 rates.
- "Exact" for the ±R$ 0,05 metric; model ranking from the scorecard; the displayed tally as a benchmark score.
- xlsx export, NF-e upload, live or request-time model calls, Lighthouse score, WCAG conformance, human legal review.
- "Validate passes" or "hashes match production" before section E is done.

## 6. Inferences

- A6 changes only the duel and manifest hashes: inferred from the exporter being deterministic (artifact lane ran it twice) and the edits touching only replay notes. Not run here.
- The 150 → 173 kB first-load growth comes from the duel and scenario modules: core-rebrand's inference, unverified.
- `tsconfig.tsbuildinfo` mark hit is a cached path list under `swarm/brand`; the file is git-ignored, so it should vanish from a clean checkout. Not tested.

## 7. Dead ends

- Whether split payment or art. 36 collection has been implemented: no lane found a CGIBS or RFB act; not retried here.
- Per-answer timestamps: confirmed absent by three lanes; nothing further to try.
- Production re-check and build were not run by this lane (shared `.next`/`out`, other lanes active).
