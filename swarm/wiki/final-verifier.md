# final-verifier — independent verification and candidate integration checklist

Lane: final verifier. Window: 2026-11-30 07:31–07:42 UTC. Only this file was written in the repo. Scratch in `/tmp/fv/`. No commits, installs, builds, branch switches or artifact writes. I started one temporary read-only `http.server` on port 4391 (self-terminated) and ran Playwright with `--output /tmp/fv/...`.

**The tree changed under me twice.** The integrator regenerated artifacts and edited copy at about 07:35, then committed and redeployed at about 07:42. I report two snapshots:

- **Snapshot A** = commit `09378c7`. Production served it until about 07:42.
- **Snapshot B** = commit `c0ff3a6` ("Harden evidence boundaries and production quality"), `main` level with `origin/main`. Production serves it now. I verified it first as an uncommitted working tree (07:40), then on production (07:42–07:43).

Where the text below says "uncommitted" or "not deployed" for snapshot B, that was true at 07:40 and is no longer true. One tracked file is modified after the commit: `.github/workflows/pages.yml`.

## Verdict

- **Production at `https://somi-fiscal.vercel.app/` (snapshot B) passes the Layer 0 checks I could run.** Playwright against production: 32 pass, 0 fail, 3 skip. No horizontal overflow at 320, 390, 844 or 1280 px. No console errors. All six served `/data/*.json` hashes equal the committed files. None of the retired phrases is on the page.
- Snapshot A, which was live for most of this session, had five copy violations and overflowed at every width, desktop included. Anything recorded or screenshotted before 07:42 is invalid.
- Open items remain (section "Still wrong in snapshot B"). The two I would fix before submission: the sentence "A calculadora da Receita valida aritmética CBS/IBS/IS", and the unexplained IPI gap in the proof.
- The submission video does not exist (three scripts, no recording). That Layer 0 item is unmet.

## Measurements (all run by me)

| Check | Snapshot A (07:31–07:37) | Snapshot B (07:40–07:41) |
|---|---|---|
| `npx tsc --noEmit --incremental false` | exit 0 | exit 0 |
| `npx vitest run` | 14 files, 559 tests pass | 14 files, 559 tests pass |
| `scripts/compliance/run_all.py --release` | PASS, 0 errors, 87 warnings | PASS, 0 errors, 85 warnings |
| `scripts/compliance/static_fallback_check.py` | 14 pass, 2 warn, 0 fail | 14 pass, 2 warn, 0 fail |
| `scripts/compliance/test_gates.py` | 24 tests OK, 1 skipped | OK, 1 skipped |
| `public/data/*.json` sha256 vs manifest | 5 of 5 match | 5 of 5 match; `out/data/*` identical to `public/data/*` |
| Artifacts recomputed in memory from `contabench@9a708df` via the exporter's own functions | 5 of 5 equal | 5 of 5 equal |
| Playwright, both specs, against local `out/` (port 4173) | 31 pass, 2 fail, 2 skip (run straddled the regeneration: stale `out/` vs new artifacts) | **32 pass, 0 fail, 3 skip** |
| Page scroll width at 320 / 390 / 844 / 1280 px | **Production: 1512 / 1512 / 1524 / 1524 px (overflow at all four)**. Local 07:30 build with the CSS edits: no overflow | no overflow at any of the four |
| Console or page errors on load | 0 (production) | 0 |
| Hosts contacted on load | `somi-fiscal.vercel.app` only | local only |
| **Production after redeploy (07:42–07:43)** | — | Playwright with `PLAYWRIGHT_BASE_URL=https://somi-fiscal.vercel.app`: **32 pass, 0 fail, 3 skip**. Scroll width equals viewport at all four widths. 0 console errors. Served manifest `21a0a433…`, presets `82d9d7c6…`, evidence `a7e1240e…`. |

Release-mode compliance is now green. The "13 release errors" in `conf-adversarial` and `conf-architecture` is out of date (the generated block in `PROVENANCE.md` closed them).

## Verified facts

### Engine and artifacts
- `contabench` checkout is at `9a708df74f5916ffdaad70efc75fec8c1f17c503`, clean except untracked `uv.lock`.
- The three vendored files equal `git show 9a708df:src/contabench/{schema.py,rules/registry.py,rules/transition.py}` byte for byte (sha256 `5ab394d0…`, `1f5bc005…`, `bd5fdb93…`).
- Importing `scripts/export_static_data.py` under contabench's venv and calling `export_presets`, `export_scenario_vectors`, `export_evidence`, `export_eval_scorecard`, `export_replay` returns objects equal to the five committed artifacts, in both snapshots. No file was written. This is the strongest evidence for "contabench is the only tax engine": every tax figure on screen is reproducible from the pinned upstream commit.
- Upstream receipt `data/manifests/rfb_diff_fuzz_receipt.json` hashes to `03c97650…0adc`; `MEASUREMENT_CARD.json` to `82e71949…a205`. Both match `evidence.json`.
- Receipt content read directly: `live_rfb`, RFB commit `f1eebd7c…`, DB V0073, seed 11, 10,000 vectors, 9,897 compared, 0 discrepancies, tolerance 0.00, rejected 69 (REG-011) + 34 (REG-013) = 103, `excluded_not_implemented_by_rfb: ["620001"]`, upstream `not_covered` has five items including "art. 348 cash waiver".
- `validators/rfb_diff_fuzz.py:328-341`: for `year >= 2027` the fuzzer sends our own nominal rates to the calculator. The receipt confirms arithmetic given rates, not the rates.
- I did not re-run the live RFB fuzz. Only `rfb-receipt-verifier` did.

### Presets (45 rows)
- `highlighted_tax_brl` equals legacy + CBS + IBS + IS on 45 of 45 rows.
- `recoverable_credit_brl` is `0.00` on 45 of 45 rows.
- **IPI has no proof step.** `industria-moveis` 2025 and 2026: steps give 24,188.67 + 10,192.84; `legacy_tax_brl` is 47,483.71. Cause: `transition.py:200-203` computes `ipi_brl` and adds it without appending a step. Unchanged in snapshot B.
- `bebida-acucarada` 2025 and 2026: `total_invoice_brl` 67,190.75 and 67,690.75 are R$ 0.01 below net + highlighted. Unchanged in B.
- Snapshot A: `cbs_ibs_is_arithmetic = "Conferido com Receita"` on 45 of 45 rows; fourth preset labelled "Cesta/essencial — redução de 60%".
- Snapshot B: 24 rows "Método comparado com Receita", 21 rows "Fora da conferência RFB" (all 2025 rows, all `exportacao`, all `servico-tecnologia`); labels now "Alimentos — redução de 60% (art. 128)" and "Bebida açucarada — IS hipotético"; scope note says "esta linha individual não foi enviada" and names the art. 348 waiver.
- `evidence.json` in B carries `rfb_rejected`, `excluded_not_implemented_by_rfb` and six `not_covered` items (the upstream five plus "post-2026 reference-rate correctness").

### Eval and duel
- All 16 scorecard rows: the `sha256` matches the upstream result file, and `exact_accuracy`, `n_items`, `n_unparseable` equal the upstream values. n = 110 on every row; splits `dev` and `val_cal` only; status `pilot_dev_val_only_not_test_frozen`.
- deepseek closed-book 0.4727–0.5182, with statute 0.8818–0.9091. glm rows: 51 and 26 unparseable (50 and 22 truncated).
- Duel, 12 examples: closed-book 3 exact, 8 wrong, 1 unparseable (`dev_T6_0008`); with statute 10 exact, 1 off by 0.01 (`dev_T6_0007`), 1 off by 939.30 (`dev_T6_0000`). Engine value is 0.00 on four examples (`dev_T6_0002`, `dev_T6_0005`, both `TRAJ`). Seven examples carry `LC214_ART47_SPLIT_PAYMENT_CREDIT`.
- Duel prompts use rate table `cf_senate_28_0` (CBS 9.3%, IBS 12.5% + 6.2%), a counterfactual schedule different from the presets' `mf_nota_tecnica_est_26_5`. No report mentions this. It is not an error, but the two panels must not be read as the same rate basis.
- No latency number exists in any artifact or on the page.

### Primary legal text (LC 214/2025, Planalto compiled text, fetched by me at 07:36 UTC, HTTP 200)
- Art. 31: payment providers segregate and remit IBS/CBS at settlement.
- Art. 35 § 2º: joint act of CGIBS and RFB "estabelecerá a implementação gradual" and "poderá prever hipóteses em que a adoção do split payment será facultativa". No start date in the article.
- "Pix" and "boleto" occur zero times in the whole law; "cartão" once, in an unrelated record-keeping clause.
- Art. 48: the art. 47 extinguishment requirement is waived while neither split payment nor buyer-side collection is implemented.
- Art. 125: zero rate for Cesta Básica Nacional. Art. 128 (contabench corpus): 60% reduction. The old "Cesta … 60%" label was wrong; the new label is right.
- Art. 341-F (added by LC 227/2026): 75% applies "nos casos de lançamento de ofício" to undeclared/unpaid tax or misused credit. Not per invoice, not tied to split payment.
- Art. 471-D: penalties on payment providers, in UPF per transaction.
- Art. 348 § 1º: 2026 payment waived for those who meet accessory obligations; inciso III c: 2026 rates not applied to Simples Nacional.
- Not verified by me: ADCT arts. 125–129, Lei 9.430 art. 44, any CGIBS/RFB joint act, any Senate rate resolution.

### Production and repository
- `https://somi-fiscal.vercel.app/` → 200, no redirect, no login marker; `/data/presets.json` and `/data/evidence.json` hashes equal snapshot A.
- `github.com/caiotheodoro/somi-fiscal` → 200. `github.com/caiotheodoro/contabench` → **404**. `caiotheodoro.github.io/somi-fiscal/` → **404**. RFB repo and commit `f1eebd7c…` → 200.
- `schema.py:123-129` defines the 8.8 / 11.8 / 5.9 schedule; `DATA_SOURCES.md` has no entry for a Ministry of Finance note. The schedule is unsourced.
- Production CSV download works: `somi-fiscal_industria-moveis_2025-2033.csv`, header plus 9 rows, semicolon-separated, BOM, comma decimals.
- NF-e upload on production: zero network requests after choosing the synthetic fixture; CNPJs rendered fully masked.
- `tests/unit/nfe.test.ts` has 7 `it.fails` markers (lines 401, 899, 902, 906, 919, 989, 992). `nfe-tests.md` and `conf-architecture` say 8.

## Corrections to swarm claims

| Claim | Source | Correct status |
|---|---|---|
| "Conferido com Receita" on each row | exporter, UI, video scripts, submission draft | Mislabel. No preset row is in the committed receipt. Fixed in B's artifacts and UI; still in `submission/submission-draft.md:26`, `docs/video/script-a.md`, `script-b.md`, `storyboard.md`, `check_script_c_claims.py:90`. |
| "A lei citada em cada linha" (claim-matrix A10 = OK) | `docs/legal/claim-matrix.md:51`, `script-a.md:148` | Every step has a citation, but IPI on two rows has no step at all. Say "cada passo de prova traz citação". Removed from UI and README in B. |
| "A IA explica" | README, UI, scripts A and B, storyboard, submission draft line 9 | No such feature. Removed from UI and README in B; still in the four docs. |
| "estimativa oficial" / "official estimate" | UI, `script-a.md:72`, `script-c.md:24` | Unsourced. UI in B says "estimativa de referência do motor"; scripts unchanged. |
| "Caixa a pagar" / "caixa líquido" | UI | Gross debit with zero credits. UI in B says "Débito bruto (sem créditos)". CSV column is still `caixa_a_pagar_brl`. |
| "Release gate red, 13 errors" | conf-adversarial, conf-architecture | Stale. 0 errors in release mode. |
| "Vercel superseded by GitHub Pages" | conf-adversarial | Reversed. Vercel is the live URL; Pages returns 404. |
| "e2e golden path 11/11" and "chaos 17 failed" | e2e lanes, conf-adversarial | Superseded. 32 pass, 3 skip on B's local build. Production itself still overflows. |
| "8 known NF-e gaps" | nfe-tests, conf-architecture | 7 markers. |
| "No preset compared with RFB" vs "32 of 32 matched" | adversarial-deletion vs rfb-receipt-verifier | Both hold. The 32-row match is uncommitted scratch through proxy items and cannot back a row badge. |
| "scenario rounding fails 3 of 18" | scenario-independent-check, `validation/scenario-crosscheck.md` | Stale. 18 of 18 pass. The validation file still reports the old result. |
| Compliance gate PASS means copy is clean | compliance-gates | It passed snapshot A with five copy violations on screen. The gate is lexical; a read-through is still needed. |

## Still wrong in snapshot B

1. `src/components/core/ProductApp.tsx:70`: "A calculadora da Receita valida aritmética CBS/IBS/IS". The Receita validated nothing; we compared against its open-source calculator. Use "A aritmética CBS/IBS/IS do motor foi comparada com a calculadora da Receita".
2. `ProductApp.tsx:180`: hero still says "a CBS substitui PIS/Cofins". Acceptable in substance (ADCT art. 126), but README now uses the cited wording and the hero has no citation.
3. "−35,2% vs 2025" still sits beside the gross-debit figure on the default view (three deltas). With credits at zero and legacy taxes self-modelled, this reads as a tax cut. Operator decision.
4. IPI proof gap and the two R$ 0.01 totals: no UI note. `TimeMachine.tsx:235` only says "Legados soma ICMS ou ISS, PIS/COFINS e IPI".
5. Rate triple "CBS 8,8%, IBS estadual 11,8%, IBS municipal 5,9%" and "Cenário: mf_nota_tecnica_est_26_5" are still shown. Labelled as an estimate, so inside the boundary; the id still implies a Ministry source nobody pinned.
6. IBS 2029–2032 ramp is cited to `LC 214/2025 art. 12 § 2º` in the proof with no "premissa do modelo" note. Not checked whether B's UI adds one.
7. CSV has no disclaimer line and keeps `caixa_a_pagar_brl`.
8. `submission/submission-draft.md` (lines 9, 26, 172) and all three video scripts plus storyboard still use the retired labels and tagline. Hash tables in docs quote snapshot A hashes for `presets.json`, `evidence.json` and the manifest.
9. `validation/scenario-crosscheck.md` reports a failure that no longer exists.
10. `src/modules/scenario-lab/copy.ts:6` and the frozen contract point at `docs/legal-review.md`, which does not exist. Do not edit the contract; record the mapping to `docs/legal/*.md` in `PROVENANCE.md`.
11. `src/lib/data.ts:19-22`: `brl(null)` returns "R$ 0,00". No current caller passes null on screen (0 hits for a spurious zero in my probe), but it is a trap.

## Layer 0 status against `contracts/release-contract.json`

| Item | Status | Evidence |
|---|---|---|
| `production_url_zero_login` | Met (B is deployed) | 200, single host, no auth marker, e2e zero-login test passes on production |
| `preset_driven_2025_to_2033_simulator` | Met | 5 presets × 9 years, e2e year walk centavo-exact |
| `per_row_proof_citation_panel` | Met, with the IPI gap | 118 steps, all cited |
| `coverage_labels` | Met in B; mislabelled in A | counts above |
| `replay_first_model_vs_engine_duel` | Met | status `real_recorded_replay_runs_not_live`, "Gravado, não ao vivo" on screen |
| `human_signoff_card` | Present as static text | `ProductApp.tsx` Signoff section; no named reviewer, no human legal review happened |
| `csv_export` | Met | download verified on production and local |
| `readme_license_provenance_submission_video` | README, LICENSE, PROVENANCE present; submission is a draft with placeholders; **no video** | file listing |

Forbidden claims on the rendered page (both snapshots): no countdown or `role="timer"`, no Pix/boleto, no 75% (the only "75%" hit is inside "9,75%"), no "cada centavo", no latency figure. Exact future rates are shown but labelled estimates.

Layer 1: NF-e is removed from the page in B (no file input, nav link gone). Scenario Lab is still mounted and in the nav, off by default with the hypothetical disclaimer; its arithmetic cross-check passes, its premise has no reviewer.

## Candidate integration checklist

Done and verified by me on production: commit, push, redeploy; served artifact hashes equal the repo; e2e green; no overflow; retired phrases absent; NF-e unmounted.

Remaining, in order:

1. Fix items 1 and 4 in "Still wrong in snapshot B" (one sentence; one note on `industria-moveis` 2025/2026 and `bebida-acucarada` 2025/2026). Decide item 3.
2. Update or remove stale docs: submission draft (lines 9, 26, 172 and placeholders), one video script (retire the other two), storyboard, `validation/scenario-crosscheck.md`, and every hash table that quotes `3fafe4eb…` (presets), `87087283…` (evidence) or the old manifest.
3. Re-run on the final commit: `npm run validate`, `python3 scripts/compliance/run_all.py --release`, `python3 scripts/compliance/test_gates.py`. Expected: 559 unit tests, 0 gate errors.
4. After any further deploy, repeat the production check: `PLAYWRIGHT_BASE_URL=https://somi-fiscal.vercel.app npx playwright test` (expect 32 pass), and compare the served `/data/artifact-manifest.json` hash with the committed one.
5. Settle `.github/workflows/pages.yml` (modified, uncommitted). The Pages URL returned 404 at 07:32; do not cite it.
6. Record the video against the current production build only.

## Conjectures (not verified)

- Production overflow is caused by `white-space: nowrap` on the era chip and missing `min-width: 0`; the uncommitted CSS edits remove it. Supported by the local build having no overflow, not isolated to one rule.
- The Pages workflow fails at `configure-pages` with `enablement: true`. Run log not read.
- CI on GitHub will pass with the working-tree `ci.yml` (adds Playwright). Never run on a runner.
- A Senate reference-rate resolution or a CGIBS/RFB split-payment act may exist. Nobody found or ruled one out.

## Dead ends

- Live RFB fuzz not re-run (needs the Java calculator service; out of scope for a read-only lane).
- GitHub Actions status not read (no token bound).
- ADCT text and Lei 9.430 art. 44 not fetched.
- First e2e run is not a clean measurement of either snapshot.

## Integration risks

- Snapshot B was committed and deployed while I was verifying it. My unit, gate and reproduction runs were on the working tree two minutes before the commit; I did not repeat them on `c0ff3a6` itself. The production e2e run and hash check were after the deploy.
- `contabench` is private and has no LICENSE. `PROVENANCE.md` now grants redistribution of the three vendored files under Apache-2.0 as the same owner; that is the owner's statement to make, and judges still cannot open any upstream link. The vendored copy is a reference, not runnable.
- No human tax professional reviewed the engine or the copy (upstream `DECISIONS.md` D009 and D011 say so).
- The receipt has no timestamp or jar hash; RFB upstream has moved on. Say "versão fixada".
- Port 4173 serves `out/` live; any e2e run during `next build` sees a half-written site.
- Dead code remains tracked and tested but unbundled: `src/modules/nfe/**` (now unmounted), `exportUtils.ts`, `components/evidence`, `components/a11y`, `modules/design`.
