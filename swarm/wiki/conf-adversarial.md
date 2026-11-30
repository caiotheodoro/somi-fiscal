# conf-adversarial — attack on the integrated product thesis

Conference lane. Inputs: all 33 lane reports in `swarm/wiki/` plus my own checks on the tree at HEAD `09378c7` (= `origin/main`), 2026-11-30 07:22–07:26 UTC. Only this file was written. No commits, installs, servers or artifact regeneration.

## Bottom line

The static 5-preset × 9-year table with citations and a recorded replay is defensible. The sentence wrapped around it is not: "quanto imposto incide na sua operação, conferido contra a Receita, com a lei citada em cada linha — a IA explica" fails on four of its five clauses. The repo is already public and pushed, so these are live claims.

Three things outrank everything else:

1. **"Caixa a pagar" is a gross debit with no credits, and the default screen shows "−35,2% vs 2025" beside it.** A reader takes that as "the reform cuts this company's tax by a third".
2. **`contabench` is private** (github.com returns 404). Every "audit it yourself" pointer (engine commit, receipt, run summaries) leads nowhere for a judge, and the vendored copy does not run.
3. **Layer-1 features (NF-e upload, Scenario Lab) are in the main navigation.** NF-e has known masking gaps and ends in a draft nothing can compute.

## Thesis, clause by clause

| Clause | Verdict | Evidence |
|---|---|---|
| "na sua operação" | False | Five fixed presets. NF-e upload yields `draftOracleFacts`, which no engine consumes (static export, no `api/`). |
| "conferido contra a calculadora da Receita" | True only for CBS/IBS/IS arithmetic on inputs we supply | Receipt: 9,897 compared, 0 discrepancies, all goods / `lucro_real` / legacy rate 0. For 2027+ the fuzzer sends our own rates (`rfb_diff_fuzz.py` L328–341). In the hero example, R$ 21.951,22 of R$ 30.751,22 (71%) is legacy tax labelled "Modelo próprio". |
| "a lei citada em cada linha" | False on some rows | `industria-moveis` 2025/2026: proof steps give 24,188.67 + 10,192.84; `legacy_tax_brl` is 47,483.71. The other 13,102.20 (IPI) has no step. The 2029–2032 IBS ramp is cited to art. 12, which does not set it. IS rates have no law. |
| "ano a ano até 2033, quanto imposto incide" | Misleading | `recoverable_credit_brl` is `0.00` in 45/45 rows. 2027+ rates are estimates. The 2026 cash figure depends on the art. 348 waiver, which the receipt does not cover and the UI list omits. |
| "A IA explica" | False | No explanation feature exists. The heading sits on a panel showing a model getting 8 of 12 closed-book answers wrong (`ProductApp.tsx:126`). |

## Verified by me this session

- `npx tsc --noEmit --incremental false`: exit 0. `npx vitest run`: 14 files, 559 tests, all pass.
- `scripts/compliance/run_all.py`: dev mode 0 errors, 102 warnings; `--release` 13 errors, all `PROVENANCE.md`.
- `github.com/caiotheodoro/somi-fiscal` → 200; `github.com/caiotheodoro/contabench` → 404; `caiotheodoro.github.io/somi-fiscal/` → 404. Workflow badges: `ci.yml` passing, `pages.yml` failing.
- `ProductApp.tsx` mounts `TimeMachine`, `ProofDagExplorer`, `NfeUpload`, `DuelReplayPanel`, `ScenarioLab`; nav links to all five.
- Rendered `out/index.html` (07:21 build) contains, on the default view:
  - "Caixa a pagar R$ 30.751,22 · −R$ 16.732,49 (−35,2%) vs 2025"; the table's 2033 row shows −R$ 20.983,71.
  - "usa uma estimativa oficial (CBS 8,8%, IBS estadual 11,8%, IBS municipal 5,9%)". No source for this schedule is pinned in `contabench/DATA_SOURCES.md` (legal-lc214-primary, legal-copy-matrix).
  - "Cesta/essencial — redução de 60%".
  - "Conferido com Receita" on the selected row and in the proof header.
  - "A evidência da Receita não cobre": 5 items, including "credit appropriation"; no art. 348 waiver, no 103 rejected vectors.
  - Scorecard table: deepseek dev rows only (51,8% / 88,2%), columns acerto, EFL bps, citação F1, falhas. No n, no tolerance note.
- `presets.json`: 45/45 rows carry "Conferido com Receita", including 2025 and export rows.
- `DuelReplayPanel.tsx:106` prints raw `rule_id`. Six of 12 examples carry `LC214_ART47_SPLIT_PAYMENT_CREDIT`.
- Duel "truth" is 0.00 on 4 of 12 examples. On `dev_T6_0000` the statute-arm gap of 939.30 sits entirely in legacy tax (the engine's proof applies the Tema 69 PIS/Cofins base; the model's answer does not), i.e. "Modelo próprio" arithmetic. That reading is my inference from the two breakdowns.
- `tests/unit/nfe.test.ts` has 7 `it.fails` known-gap markers (its wiki report says 8): namespace not checked (2), 10-digit phones unmasked (2), second e-mail domain leaks (1), lone surrogate (1), `parseNfeBytes(null)` throws (1).
- `test-results/` from another lane's Playwright run against the real export (07:23–07:24): `.last-run.json` status `failed`, 17 failed ids, all directories `chaos-*`.
  - Three are hard assertions: page scroll width 1512–1524 px at 320, 390 and 844 px viewports. At 320 px the offenders named are `TimeMachine_eraChip`, `div.card`, a label and an input.
  - The rest are 30 s timeouts. Load average was 3.3–4.3 with 4 workers; I did not determine whether they are real.
- Uncommitted on disk: `playwright.config.ts`, `scripts/compliance/README.md`, `test_gates.py`, edits to `vitest.config.ts`, `.gitignore`, `globals.css`, two gate files.

## Stale or conflicting lane reports

| Claim | Status now |
|---|---|
| "Nothing committed", "no UI", "no vitest/playwright config" (8+ reports) | Stale. HEAD `09378c7` is pushed; both configs exist. |
| scenario-independent-check: 3 of 18 fail, `npm test` red | Stale. `scenarioMath.ts` was replaced; 18/18 pass. `validation/scenario-crosscheck.md` still reports the old result. |
| duel-ui / accessibility: shell renders null as "R$ 0,00" | Fixed for the duel (panel mounted). `brl(null)` in `src/lib/data.ts` still returns "R$ 0,00" for any other caller. |
| adversarial-deletion: "no preset was compared with RFB" | Contradicted in part. rfb-receipt-verifier matched 32 of 32 rows (four presets, 2026–2033) live through goods-NCM proxy items. That run is scratch in `/tmp`, not committed evidence, and does not cover 2025 or the export preset. |
| deployment-vercel-research: deploy on Vercel, `output: "standalone"` | Superseded. `next.config.ts` is `output: "export"` with a GitHub Pages workflow that is failing. |
| e2e-golden-path: 11/11 pass | True for the 07:13 snapshot. The chaos suite fails on the same export. |
| contabench pin of the LC 214 page hash | Not reproducible (per-request script in the page); legal-lc214-primary gives a stable body hash. |

Thirty reports repeat the same manifest and receipt hashes. That is one piece of evidence: the files were not altered. It says nothing about legal correctness, which no lane and no test checks. Upstream `DECISIONS.md` D009 states no tax professional reviewed the engine beyond CBS/IBS arithmetic.

## Cut list, ordered by risk

| # | Cut or change | Why | Owner |
|---|---|---|---|
| 1 | Rename "Caixa a pagar" / "caixa líquido" to "Débito bruto (sem créditos)" and remove the "vs 2025" deltas and percentages | Largest misleading number on screen; credits are zero in every row and listed as not covered | time-machine, shell |
| 2 | Remove "A IA explica" from `ProductApp.tsx:126`, README, video scripts A and C | No such feature; contradicts the panel below it | shell, docs |
| 3 | Remove NF-e upload from nav and page | Layer 1 without independent verification; 7 known gaps; element names for IBS/CBS from memory, not XSD; "CPF/CNPJ mascarados" is not true for phones and e-mail lists; output is a dead end | shell |
| 4 | Decide contabench visibility before submission; if it stays private, stop calling proofs "auditable" by third parties and state the vendored copy is a reference, not runnable | Judges get 404 on every upstream link; upstream has no LICENSE; `PROVENANCE.md` says "post-event-origin" for an engine with earlier commits | operator |
| 5 | Move "Conferido com Receita" off rows into one method card; print 9,897 compared, 103 rejected, and the receipt's own `not_covered` (with art. 348) | 2025 and export rows are outside the receipt; `forbidden_claims` item 5 is adjacent | exporter, time-machine, proof-dag |
| 6 | Replace "estimativa oficial" with "estimativa" and drop the rate triple from the sentence, or pin the source | Unsourced; boundary "no exact future rates as settled" | time-machine |
| 7 | Rename the "Cesta/essencial — redução de 60%" preset | Art. 125 is zero rate; 60% is art. 128 (legal-copy-matrix) | exporter |
| 8 | Hide `bebida-acucarada` (IS rate has no law; two rows off by R$ 0,01) and annotate or hide `industria-moveis` 2025/2026 proof (IPI gap) | Proof that does not add up is what a judge with a calculator finds | exporter, shell |
| 9 | Duel: drop `dev_T6_0002`, `0005`, both `TRAJ` items; show the rate-table id; map rule ids to human labels | Truth 0.00 from pooled credit netting contradicts art. 47 § 1 segregation; raw "SPLIT_PAYMENT" id on 2027+ items; no art. 48 waiver in the engine | duel, exporter |
| 10 | Scorecard: add n = 110, the R$ 0,05 tolerance, and "piloto" to the column header; remove EFL and citation F1 columns | "acerto 88,2%" reads as a benchmark result | shell |
| 11 | Scenario Lab: keep off by default; move below sign-off or behind a link | Arithmetic cross-check now passes, but the premise (simple carrying cost) has no reviewer | shell |
| 12 | Fix mobile overflow or stop claiming mobile support; fix or disable the Pages workflow; submit only a URL that returns 200 | Hard failures observed today | shell, operator |
| 13 | One video script; complete `PROVENANCE.md`; add gates to CI in `--release` mode | Three scripts quote different examples; release gate is red | docs, compliance |

## Fragile lanes

- **nfe-parser / nfe-tests / security-xml-threatmodel**: about 370 tests and a threat model for a feature that should not ship. Tests use a fake DOM built from the scanner's own tree, so the cross-check is not independent.
- **proof-dag-ui**: edges inferred by value equality; step badge repeats the row-level Receita label.
- **e2e-chaos**: validated on hand-written fixtures only before today; first real run is red.
- **compliance-gates**: lexical. It passed "estimativa oficial", "A IA explica" and "Caixa a pagar"; the numbers gate accepts any value that appears in any artifact.
- **design-system / accessibility-polish**: built, not imported by the shell; seven CSS variable namespaces coexist.
- **export-utils**: unused duplicate of `csv.ts`.

## Conjectures (not verified)

- The Pages failure comes from `configure-pages` with `enablement: true` lacking permission. I did not read the run log.
- The chaos timeouts are caused by the suite's control sweep on the real UI plus VM load, not by app crashes.
- The CI "passing" badge refers to `09378c7` rather than `be3fe99`.
- Event rules may restrict pre-existing code; the hackathon rules are not in the repo.
- A Senate resolution for the 2027 CBS rate may already exist, which would make the 8.8% estimate checkable.

## Dead ends

- GitHub API was rate-limited unauthenticated; I used page status codes and badge SVGs instead and did not bind the token.
- I did not run Playwright: port 4173 was in use by another lane's run.
- I did not re-run the exporter, the live RFB fuzz, or any primary-source legal fetch.
- `swarm/wiki/conf-legal-evidence.md` appeared while I was writing; I did not read it.

## Integration risks

- Cuts 5, 7, 8 and 9 need `scripts/export_static_data.py` and regenerate `public/data/*`. That invalidates the hash tables in at least six documents and three video scripts, and `artifactSchemas.test.ts` pins labels and key sets.
- Removing NF-e from the shell leaves `tests/unit/nfe.test.ts` green but makes two chaos tests skip; removing the module breaks 372 tests.
- `out/` is a 07:21 build; `globals.css` has changed since. Re-export before any e2e run is cited.
