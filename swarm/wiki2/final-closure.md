# final-closure — adversarial closure of the reworked product

Closure lane, 2026-11-30 14:37–14:50 UTC (VM clock). Wrote only this file. No product file, artifact, commit, install, deploy, branch switch, deletion or upstream change. "Parent brand" stands for the company name, which the repo's private-mark gate flags at error level.

Tree: `main` at `9de366f` plus every lane's uncommitted edits. No file outside `swarm/wiki2/` has changed since 14:25, so this is the state `final-verifier.md` and the three conference reports describe. This report does not repeat them. It adds attacks they did not run, then gives the shortest correct path.

## Executive answer

**The product survives. The working tree does not ship as it stands.**

- I could not falsify the core: one engine, static artifacts, honest labels, a recorded (not live) model comparison.
- Three gates are red and CI runs all of them. One artifact sentence asserts an unverified legal fact. Production still serves the old duel and scorecard.
- The fixes are small and mechanical (§4). Six decisions are the owner's alone (§6).

## 1. Attacks run here and what happened

| # | Attack | Result |
|---|---|---|
| K1 | Is the Receita receipt stale against the pinned engine? Recomputed `engine_fingerprint()` at contabench `9a708df` and compared with the receipt | **Survives.** Both are `7ebabc4a…8993b`. Receipt file sha256 `03c97650…0adc` equals the one shown on the page. The baseline regrade listed this as unchecked |
| K2 | Is there a second tax engine in the browser? Read `scenarioMath.ts`, `selectors.ts`, `CompositionBar.tsx`, `duelMath.ts`, `lib/data.ts` | **Survives.** No rate × base anywhere. Scenario lab is carrying-cost arithmetic on user inputs; time machine only sums and differences engine fields for display |
| K3 | Is there a second engine in the exporter? Read `scripts/export_static_data.py` | **Survives.** Tax values come from `evaluate_transition` and `generate_full_split`. The only local arithmetic is the scenario vectors (`:694-698`), labelled hypothetical |
| K4 | Do post-2026 rows pass estimates off as law? | **Survives.** All 35 rows from 2027 carry "Alíquota estimada"; schedule is `mf_nota_tecnica_est_26_5`, passed explicitly. The fuzzer itself says the Receita data has reference rates for 2026 only (`rfb_diff_fuzz.py:329`), and the page lists "correção das alíquotas de referência pós-2026" as not covered |
| K5 | Do the 45 preset rows reconcile to the centavo? | **Partly fails.** `bebida-acucarada` 2025 and 2026: price + total destacado = 67.190,76 / 67.690,76, but total da nota = 67.190,75 / 67.690,75. Known since the first swarm (`validation/evidence-audit.md:94`), still not disclosed on screen |
| K6 | Does "débito bruto / saldo" hold on every row? | **Fails on four rows.** In 2026, `net_cash_payable_brl` is below total destacado by the waived test amounts (four presets; export is zero). Same finding as final-verifier §2.4; confirmed independently |
| K7 | Are the displayed duel examples cherry-picked? | **Rule survives, picture is skewed.** The rule is structural (all 10 T6 items, one trajectory, one control). But closed-book centavo-exact is 3/16 displayed, 22/60 in the pool, 46,4 % on the 110-item dev row; statute text is 14/16, 43/60, 75,5 %. The displayed gap is about twice the measured one. The pool row is in the count table; no sentence says the displayed set is harder |
| K8 | Is a "model error" actually a gold error? Recomputed `dev_T6_0000` by hand | **Survives.** Gold 23.515,39 follows from ICMS inside the price and PIS/Cofins excluding ICMS. The statute-text answer 24.454,69 is the same sum without that exclusion. A real miss |
| K9 | Is any gold legally indefensible? Read `dev_T6_0002/0003/0005` | **Contestable, flagged.** In `dev_T6_0003` the credit reduces ICMS (IBS and CBS are zero) and the closed-book answer is scored exact for doing so. `dev_T6_0002` scores the ISS charged as an error. Both are tier `contestable_premise`; the specific `0002` note is still missing |
| K10 | Rendered text of the built page (1.181 nodes, `/tmp/fv-copy/out`, sources identical to the tree by `diff -rq`) for in-force, live, certified, guaranteed, official | **Survives.** Only negations and scope limits. "Gravado, não ao vivo" is the single "ao vivo" |
| K11 | Would a broad `git add` leak anything? | **Fails if done.** `swarm/brand/` (1,5 MB, private landing-page source, `Satoshi-Variable.ttf`) is untracked and not ignored. No key or token pattern found in the tree. Video media is ignored |
| K12 | Gates, re-run here | `npx vitest run`: 611 pass, **5 fail** (`tests/unit/artifactSchemas.test.ts`). `scripts/compliance/run_all.py`: **exit 1** (private mark 231, CNPJ 1, `artifact.unlisted` 1). `submission/verify_hashes.py --offline`: PASS, 7 files |
| K13 | Production against the tree | **Fails by design until deploy.** `evidence`, `presets`, `scenario-vectors` match; `duel-replay`, `eval-scorecard`, manifest differ; `prompt-materials.json` is not served |

## 2. Strongest counterargument

The part of the page a judge remembers is the duel, and the duel is the weakest evidence in the product.

- It is one model, 110-item pilot subsets, on splits whose prompts and gold were revised after the answers were read (artifact caveat 2, not on screen).
- Six of the sixteen displayed examples rest on a per-operation credit the legal lane could not square with art. 47 § 1º I. One of them marks a statute-defensible answer as wrong; another marks a contestable one as exact.
- The displayed set doubles the measured gap between the arms (K7).
- Nobody outside the owner can rerun the engine, and no tax professional reviewed any of it.

So the section title "Quem calcula é o motor. O modelo só é comparado com ele" is supported, but any reading of it as "models fail at the reform, the engine does not" is not. The honest product is the simulator plus the Receita receipt; the duel is an illustration.

Why it still survives: every one of those limits is in the artifact, and after §4 each is on screen. The claim that remains is narrow and true: recorded answers, compared to a deterministic reference, under stated premises.

## 3. Verified facts, inferences, dead ends

**Verified here**: K1–K13 above. Measurements: 45 preset rows; 2 rows off by R$ 0,01 on the invoice total; 4 rows where the net field is below total destacado; 16 displayed and 60 pool examples; 15 of the 60 pool items are zero-value export controls.

**Taken from other lanes, not re-run**: `tsc` (22 errors, all under `swarm/brand`), `next build` (first load 173 kB), Playwright (40 pass, 3 skipped, 2 fail at `accessibility.spec.ts:709`), `npm audit` (0), exporter byte-reproducibility, 32 of 32 prompt hashes. The tree has not changed since they were measured.

**Inferences**
- ADCT arts. 126 and 127 support the 2027 hero sentence and era text. Read from memory and the repo's claim matrix; no primary source fetched in this lane.
- A clean CI checkout fails on the 5 unit tests, `artifact.unlisted`, the `duel.module.css:2` mark hit, `docs/BRAND.md` if committed, and the 2 e2e failures. Not run in CI.

**Dead ends**
- Whether split payment has been implemented: no lane found an act. Not retried.
- Per-answer run times: absent upstream. Nothing to try.
- The narrated video was not watched or listened to by any lane, including this one.

## 4. Simplest correct integration path

Order matters. Steps 1–3 are code; 4 is one export; 5–7 follow the hashes.

1. **Exporter truth** (`scripts/export_static_data.py`)
   - `:481` → "Esta revisão não confirmou se o split payment está em operação. O exemplo não depende disso, apenas do dado hipotético de extinção do débito."
   - Add a flag and note, by rule, when the closed-book answer equals `legacy_tax_brl` and `zero_truth_from_credit_floor` is set.
   - Add a note, by rule, when the credit is netted while IBS + CBS are zero (`dev_T6_0003`, `0002`, `0005`): the credit reduced legacy tax, which the product does not claim the law allows. The existing `credit_exceeds_ibs_cbs_debit` note says this; make it lead.
   - pt-BR money in notes; engine path from an environment variable.
2. **Gates**
   - `tests/unit/artifactSchemas.test.ts` to schema 1.1.0 (keys, signed `error_brl`, strict ≤ tolerance).
   - `supplementary_artifacts` in `check_provenance.py` and `static_fallback_check.py`.
   - `tsconfig.json` exclude `swarm`; `.gitignore` add `swarm/brand/`.
   - Remove the parent-brand word from `src/modules/duel/duel.module.css:2`.
3. **Interface** (four strings, one attribute)
   - One label for `net_cash_payable_brl`: "Valor a recolher calculado pelo motor". Drop "sem créditos" and "débitos menos créditos".
   - One line under the comparison table: "O total da nota é arredondado pelo motor em separado e pode diferir em R$ 0,01 da soma das linhas."
   - Scorecard note: add the artifact's second caveat in pt-BR.
   - Duel count table: one sentence that the displayed examples are a harder subset than the pool; `role="region"`, `aria-label`, `tabIndex={0}` on the scroll wrapper.
4. **Export once**, from the repo root: `/home/ubuntu/repos/contabench/.venv/bin/python scripts/export_static_data.py`. Only `duel-replay.json` and the manifest should change.
5. **Documents**: `python3 scripts/compliance/gen_provenance.py`; refresh the hashes and counts in `submission/` and `validation/evidence-audit.md`; mark performance and accessibility reports as measured on the old deployment.
6. **Stage by explicit path.** Never `git add -A`. Leave `swarm/brand/`, `swarm/wiki2/`, `swarm/somi_regrade_swarm.py` and `docs/BRAND.md` out unless the owner changes the mark policy (§6.1).
7. **Deploy, then prove** (§7).

## 5. Rejected ideas and cut list

| Idea | Verdict | Reason |
|---|---|---|
| Fix the R$ 0,01 invoice total in the interface | Rejected | That is tax arithmetic in the browser. Disclose it; fix upstream later |
| Recompute or drop the contestable gold | Rejected | Changes upstream gold and invalidates the recorded answers. Annotate instead |
| Hide the six contestable examples | Rejected | Makes the selection outcome-dependent. Keep them, tiered |
| State that split payment is not in operation | Rejected | As unverified as the opposite |
| NF-e upload, xlsx button, `/api/duel`, `/api/oracle`, simulated streaming, in-browser hash check | Cut | Per `conf-scope.md`; none is imported by the page |
| Mounting the brand's agent-state animation | Cut | Reads as live model activity |
| Committing the Satoshi font | Cut | Licence unchecked |
| Shipping `public/brand/` unreferenced | Cut unless wired | 17 public files nothing uses |
| Quoting old performance, accessibility or test counts for the new build | Cut | Measured on `dpl_2SDyvqbT…` and the old palette |
| Submitting the existing narrated video beside the new deployment | Cut | It shows the old interface, 12 examples, and one line that becomes false |

## 6. Operator-only decisions

1. **Mark policy.** The header and favicon now carry the Somi mark while `PROVENANCE.md:15` says no parent-brand marks ship. Amend the policy and gate with a dated reason, or revert the lockup.
2. **`prompt-materials.json`.** Publishing it exposes prompt scaffolding from the private upstream beyond the written grant. Irreversible once deployed. Without it, drop the "hashes recomputable" wording.
3. **contabench.** Keep private with the stated limitation (recommended for this release), or commit the draft `LICENSE`/`NOTICE` and re-pin every artifact. Do not mix.
4. **Human tax review.** None happened. Either get one, or keep `reviewed_by_tax_professional: false` and the "não é parecer" lines everywhere.
5. **Video.** Re-record against the new deployment and have one person watch it, or submit the old take labelled with its deployment id. State the synthetic voice either way.
6. **Event fields.** Hackathon name, track, team, contact, video URL. Not in any repository.

Smaller: Satoshi self-hosting at deploy or the name-only stack (visitors see the system sans today).

## 7. Final verification commands

Run from the repo root after §4, in this order. Every one must exit 0.

```bash
npx tsc --noEmit --incremental false
npx vitest run
python3 scripts/compliance/run_all.py
python3 scripts/compliance/test_gates.py
python3 scripts/compliance/static_fallback_check.py
npm run validate
PLAYWRIGHT_CHROME_PATH=/home/ubuntu/.local/bin/google-chrome npm run test:e2e
python3 submission/verify_hashes.py --offline
npm audit --omit=dev && npm audit
git status --short            # confirm nothing under swarm/brand is staged
# after deploy
python3 submission/verify_hashes.py
curl -s https://somi-fiscal.vercel.app/ | grep -c "Acerto ao centavo"   # expect 1 or more
```

Upstream receipt freshness (read-only; run in the contabench checkout):

```bash
.venv/bin/python -c "import sys,json; sys.dont_write_bytecode=True; from contabench.validators.rfb_diff_fuzz import engine_fingerprint as f; print(f()==json.load(open('data/manifests/rfb_diff_fuzz_receipt.json'))['engine_sha256'])"
```

## 8. Claims that must not be made until §7 passes

- "Validate passes", "CI green", "hashes match production", any test count for this tree.
- Any performance, Lighthouse or WCAG statement about the rebranded build.
- A run date; split payment in or out of operation; post-2026 rates as law.
- "Exact" for the ± R$ 0,05 metric; a model ranking; the 16-example tally as a score.
- xlsx export, NF-e upload, live model calls, human legal review, human narration.

## 9. Integration risks

1. A contabench commit before the export moves the pin and changes all five hashes.
2. Changing the CSV header for `net_cash_payable_brl` can break `tests/e2e/golden-path.spec.ts`; grep first.
3. First load grew 150 → 173 kB; cause unmeasured.
4. `/tmp/fc-compliance.json` is left from this lane; nothing else was written.
