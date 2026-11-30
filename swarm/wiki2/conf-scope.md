# conf-scope — ship / cut / defer

Conference lane. Read all 24 files in `swarm/wiki2/` (as of 2026-11-30 14:26 UTC by VM clock) and re-measured the
gate state below. Wrote only this file. No product file, artifact, commit, install, deploy or upstream change.
"Parent brand" below means the company brand named in the brief; the word itself is avoided because the repo's
`private-marks` gate counts it as an error (see blocker B3).

## Decisions

| Item | Decision | Shown in product | Claimable in README / submission / video |
|---|---|---|---|
| NF-e upload | **Cut from this release. Keep hidden.** Hardened parser stays in the tree as an unimported library | No | Only "parser exists, hidden, not enabled" |
| xlsx export | **Defer. Do not wire.** `xlsx.ts` + its test stay in the tree, unimported | No | No. CSV is the export |
| Request-time model duel (`/api/duel`) | **Cut. No revisit path under the current contract** | No | "Gravado, não ao vivo" stays |
| Serverless oracle (`/api/oracle`) | **Cut from this release.** Post-submission option under the 7 conditions in `validation/serverless-decision.md` | No | No |
| Simulated streaming of recorded output | **Cut. Do not build** | No | No |
| In-browser hash check | **Cut from this release.** `submission/verify_hashes.py` covers the same need offline | No | The script, yes |
| Narrated video | **Ship only after re-recording against the final deployment and one human viewing.** The existing take is of the old build | n/a | Synthetic voice must be stated |
| Submission blanks (O1–O14) | **Ship the draft with blanks marked operator-required. Invent nothing** | n/a | n/a |
| contabench auditability | **Ship the stated limitation (private upstream, hashes only).** Owner actions B and C; no publication, no re-pin | Limitation text | "Judges cannot rerun the engine" stays |
| `prompt-materials.json` | **Ship, conditional on the owner's explicit grant (O14) before deploy.** Otherwise drop the file and the reproducibility claim for the statute-text hashes | Link from duel panel | Only with the grant |

## Reasons, by item

### NF-e — cut, keep hidden
- Verified here: nothing outside `src/modules/nfe/` imports it (`grep -rn "modules/nfe\|NfeUpload" src`), so it is not in the bundle.
- Lane verdict (`nfe-completion.md`): 379 tests pass, 8 former `it.fails` closed, 26/26 Chrome DOMParser agreement. Not enable-ready.
- Blockers are outside the parser and cannot be closed in this swarm:
  1. No engine path behind an uploaded note. Showing a result would need a contabench call (cut, above) or a second calculator (forbidden).
  2. `NfeUpload.tsx` never rendered or styled; threat-model checks §8.9–8.13 never run; Firefox/Safari not run.
  3. Single-occurrence rule, 13v2 width and the reform group names come from recollection, not from an XSD. A valid note could be refused.
  4. `promotion_bar.layer1` requires independent verification; the lane's own tests do not count.
- Regrade P2-13 closes as "cut by decision; parser hardened". The three skipped NF-e e2e tests stay skipped.

### xlsx — defer, unwired
- Verified here: `xlsx.ts` is imported only by `tests/unit/xlsx.test.ts`; not exported from `time-machine/index.ts`; `ProductApp.tsx` and `TimeMachine.tsx` do not mention it.
- Lane evidence: 13 tests, byte-deterministic, openpyxl loads 5 workbooks, 405 amount cells equal `presets.json`.
- Not done: no file was opened in Excel or LibreOffice (neither is on the VM). A spreadsheet export that a judge's Excel refuses is worse than no export.
- Promotion condition (one step, human): open one generated file in Excel and LibreOffice under a pt-BR locale, check amounts are numeric with two places. Then one button and the `TimeMachine.tsx:270` status string. Not before.
- Regrade P2-14 closes as "deferred; writer exists, unverified in a real application".

### Serverless and live duel — cut
- Verified here: production `/` serves `dpl_2SDyvqbT4C1SuVoRiTFPCwGhhGP7`; no `api/` directory; `next.config.ts` is a static export.
- Model duel: no hashed artifact for a fresh answer, paid key behind a zero-login URL, no recorded latency to size a timeout (upstream usage logs have no timestamps), 3.0% `length` and 4.3% retried calls in 2,810 records. Also a hard rule of this release.
- Oracle: engine is ready (45/45 parity, measured by the lane) but the deployment path is untested and touches the static floor; coverage and legal labels exist for 5 presets only; free input would present estimated post-2026 rates as a calculator.
- Hash check in the browser: honest idea, but it adds the first runtime `fetch` in `src/`, with its own timeout, error state and e2e. `static_fallback_check.py` would then report a real network call site. Not worth it against open blockers.
- Regrade P2-15 closes as "cut by decision".

### Video — re-record, then ship
- Exists (verified by `ls`): 4 media files, 98 MB, git-ignored (`docs/video/final-assets/media/.gitignore:3`). 179.3 s, 1080p, pt-BR captions (lane measurement).
- It records the pre-rebrand dark build with 12 duel examples. The working tree has the paper shell, 16 examples and centavo-first scorecard.
- Known stale beats once the tree deploys: b02 (button text case), b16, b17 (duel examples and tallies), b21 ("a coluna de acerto tolera até cinco centavos" is now false for the first column).
- Not acceptable: submitting this take next to a rebranded deployment. Acceptable: re-run `pipeline/02_record.cjs` against the final URL after updating `pipeline/script.json`, then one human watches and listens end to end.
- Must be stated wherever the video is linked: synthetic voice (piper `pt_BR-faber-medium`), no human narration. Voice-model licence beyond the model card is unverified.
- Four word-level slurs in the audio ("Somi", "operação", "CSV", "legado") are covered by captions; ship the captions-burned variant.
- Media stays out of git; publish hashes only. Upload and URL are the operator's (O7).
- Fallback if re-recording fails: ship the silent master of the new build with captions. Do not ship the old narrated take.

### Submission blanks — cannot be closed by agents
- O1–O8, O13: event name, track, deadline/form, team, members, contact, video URL, eligibility of pre-existing code. No file in the repo holds any of these. Regrade P1-8 stays open on the operator.
- O11: no human tax or legal review happened. Regrade P0-6 stays open; the text must keep saying so.
- O9, O10, O14 are owner decisions that block integration (below).
- Do not copy an e-mail from git metadata.

### contabench auditability
- Verified here: `github.com/caiotheodoro/contabench` returns 404 unauthenticated; upstream HEAD `9a708df…`; untracked `LICENSE`, `NOTICE`, `uv.lock` in the upstream checkout (drafts by the licence lane, not committed).
- Decision follows `validation/contabench-auditability.md` §5: option A (stated limitation) now; B (owner commits the licence upstream, stays private) and C (extend the `PROVENANCE.md` grant) are owner acts.
- No agent commits the upstream licence: a licence is the owner's legal act, and a new upstream SHA re-stamps every artifact on the next export.
- Keep the pin at `9a708df`. The `license.upstream-missing` warning stays and is honest.
- No public snapshot or visibility flip in this release: it is irreversible and would expose the never-scored `test_frozen` generator before `prereg-v1` exists.
- Regrade P0-5 closes as "limitation stated; licence drafted, awaiting owner".

## Verified facts (measured by this lane, 14:27–14:29 UTC)

1. `python3 submission/verify_hashes.py --offline`: PASS, 6 data files match the working-tree manifest.
2. Production against working tree: `presets`, `evidence`, `scenario-vectors` equal; `duel-replay` (`ac18257d…` vs `7ad8a1d9…`), `eval-scorecard` (`ac719566…` vs `de4262c0…`) and the manifest differ; `/data/prompt-materials.json` is 404 in production.
3. `npx tsc --noEmit --incremental false`: 22 errors, all under `swarm/` (0 elsewhere).
4. `npx vitest run`: 16 files, 611 passed, 5 failed. All 5 in `tests/unit/artifactSchemas.test.ts` (key sets for schema 1.1.0). The `.tsx` import failures reported by two lanes are gone with vite 7.3.8.
5. `python3 scripts/compliance/run_all.py --json`: exit 1, 231 errors, 117 warnings. Errors: 208 `swarm/` brand word, 19 `docs/BRAND.md` brand word, 1 `src/modules/duel/duel.module.css:2`, 1 `tsconfig.tsbuildinfo`, 1 CNPJ under `swarm/`, 1 `artifact.unlisted` (`prompt-materials.json`).
6. `static_fallback_check.py`: 14 pass, 3 warn, 0 fail. Gzip payload 34,687 B of 40,000. New warn: `source.runtime_network` on the string `XMLHttpRequest` in `src/modules/nfe/__tests__/nfe.test.ts:503` (a test, not a call).
7. `public/data/duel-replay.json` contains "O split payment não está em operação" 6 times; source `scripts/export_static_data.py:481`.
8. `swarm/brand/` is untracked, not ignored, and holds `Satoshi-Variable.ttf` plus three `.tgz` archives. `public/brand/` holds no font.
9. `.gitignore` has no `swarm/brand` entry; `tsconfig.json` `exclude` is `["node_modules"]` only.

Not run here: `next build`, Playwright, `npm run validate` (shared `out/`, other lanes active).

## Blockers the scope decisions depend on

| # | Blocker | Owner | Action |
|---|---|---|---|
| B1 | Unverified legal statement in the artifact: "O split payment não está em operação" (fact 7). No lane verified it (`legal-credit-review.md`, late finding). It is the mirror of the forbidden in-force claim | exporter | Reword to a conditional, e.g. "este exemplo não depende de o split payment estar em vigor; a implementação não foi verificada". Regenerate once, with the contabench venv python |
| B2 | 5 unit failures in `artifactSchemas.test.ts` | test owner | Update key sets and schema version to 1.1.0; compare `error_brl` signed. Add `centavo_accuracy <= exact_accuracy` |
| B3 | Rebrand conflicts with the repo's own policy: `PROVENANCE.md:15` and `scripts/compliance/config.json:5-8` forbid the parent-brand word at error level | owner (O9) | Decide. Lowest-risk reading: ship the Somi mark, keep the parent-brand word out of tracked files, reword `docs/BRAND.md` and `duel.module.css:2`, add a `PROVENANCE.md` line on the Somi mark. Do not weaken the gate without the owner |
| B4 | `swarm/brand/` must never be staged (private LP source, font under a licence that forbids repository redistribution, archives) | integrator | Add `swarm/brand/` to `.gitignore`; add `swarm` to `tsconfig.json` `exclude`. Stage by explicit path, never `git add -A` |
| B5 | `prompt-materials.json` is outside the three-file grant and outside `artifacts` in the manifest | owner (O14), gate owner | Grant line in `PROVENANCE.md`; teach both gates `supplementary_artifacts`. Without the grant, remove the file from the export and the "hashes recomputable" wording |
| B6 | Two states: production is the old build; every measured claim (performance, accessibility, video, e2e counts) is tied to `dpl_2SDy…` | integrator | After one final export and deploy: rerun `verify_hashes.py` with production, e2e incl. `accessibility.spec.ts`, performance script; then re-record the video; then collapse the draft to one state |
| B7 | Duel count table at 320 px: scrollable region without keyboard access (`core-rebrand.md` risk 1). `DuelReplayPanel.tsx:603` wrapper has no `tabIndex`/role in the current tree | duel | `role="region"`, `aria-label`, `tabIndex={0}` |
| B8 | First-load JS 173 kB in the copy build against 150 kB at baseline (core-rebrand measurement; cause unattributed) | integrator | Re-measure on the integrated build before quoting any size |

Order matters: B1 and B5 change artifact hashes. Do both before the single final export, so hashes in `submission/` and the video are written once.

## Inferences

- The owner of contabench and the user of this swarm appear to be the same GitHub account, so O10 and O14 are likely quick decisions. They are still the owner's, and publication of prompt scaffolding cannot be undone once deployed.
- Keeping unimported `xlsx.ts` and the NF-e module in the tree does not affect the bundle. Not confirmed by a bundle analysis; inferred from the absence of imports and the static export.
- The video's stale beats are named from lane reports and string changes; the recorder was not run against the new build.

## Dead ends

- None of the event fields can be recovered from either repository.
- No spreadsheet application on the VM, so xlsx cannot be promoted here.
- No deployment permitted in this swarm, so the oracle path and the post-rebrand measurements cannot be settled by any lane.

## What stays open after this swarm, stated plainly

1. No human tax or legal review (P0-6).
2. Upstream engine private; judges verify hashes, not the engine (P0-5).
3. Run dates do not exist upstream; only commit bounds 25–27 November 2026 (P0-4, closed as unavailable).
4. Event, team, contact, video URL (P1-8).
5. Performance and accessibility numbers for the rebranded deployment: unmeasured until redeploy.
6. Satoshi is named in the font stack and not shipped; pages render in the system sans unless the owner self-hosts it at deploy.
