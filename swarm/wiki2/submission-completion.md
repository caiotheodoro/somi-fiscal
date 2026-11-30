# submission-completion — lane report

Lane: implementation. Ownership: `submission/**` and this file. Nothing else written. No commit, no branch switch, no install, no artifact regeneration, no secrets read, no server touched. Times are the VM clock on 2026-11-30 (about 13:30–13:42 UTC).

## Files written

| File | Change |
|---|---|
| `submission/submission-draft.md` | Rewritten. Adds an event/team table (all operator-required), a deployed-versus-working-tree split, strict and tolerance accuracy side by side, replay tiers, run-date and prompt-hash statements, two hash tables, a "not measured" section, an "open decisions" section |
| `submission/FREEZE.md` | Original text untouched; dated addendum appended (re-check of deployed state, deployment-id correction, working-tree hashes, integrator TODO) |
| `submission/OPERATOR-CHECKLIST.md` | New. 14 operator-required fields (O1–O14), 16 integrator items (I1–I16), final-pass steps |
| `submission/verify_hashes.py` | New. Standard-library, read-only. Hashes `public/data/*` against the manifest (`artifacts` and `supplementary_artifacts`) and against production; `--offline` skips production |

## Verified facts (measured by this lane)

- `git rev-parse HEAD` = local `origin/main` = `9de366f454ebc58b65c4170b49d83fb0197d455a`.
- `https://somi-fiscal.vercel.app/` returns 200 unauthenticated; served HTML contains `dpl_2SDyvqbT4C1SuVoRiTFPCwGhhGP7` (14 occurrences) and no other `dpl_` id.
- `submission/FREEZE.md` line 12 names `dpl_28ugLHTfu5aTL4Cqb12J8cxgnSDe`. It is the only place in the repo with that id. Recorded as a correction in the addendum.
- Production serves, fetched and hashed: manifest `21a0a433…4841191`, presets `82d9d7c6…`, evidence `a7e1240e…`, scorecard `ac719566…`, duel `ac18257d…`, vectors `b6c820e9…`. Before the artifact lane's export these equalled the working tree (6 of 6).
- After the artifact lane's export (manifest `generated_at_utc` `2026-11-30T13:36:24Z`) the working tree has: manifest `195f85e8f27c1c0d86233532822a5c99c3729c3359ab87a32de59c6205ecad84`, duel `7ad8a1d9…14efdd6`, scorecard `de4262c0…ce89c38e`, new `prompt-materials.json` `64dba5c2…71faee8`; presets, evidence, vectors unchanged. These equal the values in `swarm/wiki2/artifact-eval-upgrade.md`. Production returns 404 for `/data/prompt-materials.json`.
- `python3 submission/verify_hashes.py --offline`: PASS (7 files). Without `--offline`: FAIL, exit 1 (3 mismatches, 1 unavailable). That is the correct result before redeploy.
- `https://github.com/caiotheodoro/somi-fiscal` 200 unauthenticated; `https://github.com/caiotheodoro/contabench` 404; `https://caiotheodoro.github.io/somi-fiscal/` 404; the Receita calculator repo 200. contabench checkout is at `9a708df…`, no `LICENSE*`, only `uv.lock` untracked.
- Scorecard, read from the artifact: 16 rows; strict (`centavo_accuracy`) below tolerance (`exact_accuracy`) in 15 of 16; largest gap 0.8818 vs 0.7545 (deepseek, statute text, `dev`). Ranges in the draft were computed from the rows. `ACCURACY_TOLERANCE_BRL = Decimal("0.05")` at `contabench/src/contabench/eval/loss.py:375`.
- Working-tree `duel-replay.json`: 16 examples; tiers 9 `primary`, 6 `contestable_premise`, 1 `low_information`; tallies in the draft copied from `curation.displayed.tally_by_tier`. `run_dates.status` = `not_recorded_upstream` in both regenerated artifacts.
- Old (deployed) `duel-replay.json`: the string `LC214_ART47_SPLIT_PAYMENT_CREDIT` occurs in 6 of 12 examples (`dev_T6_0001/2/3/5/8/9`), not 5 as `regrade-baseline.md` says. The draft says six.
- Proof video: `/home/ubuntu/screencasts/rec-84e8e85c-06a9-4c35-962d-925456f8b028/rec-84e8e85c-…-edited.mp4`, ffprobe: 57.1 s, H.264 2560×1920, one video stream, no audio stream, 35,873,266 bytes, sha256 `09d4b9e26b51895fa690c7f6582f36a9c658104864427e25e62ec60439a448fa`. Not in the repo, not on a public host.
- Compliance on `submission/**` after my edits: 0 errors, 1 warning (`number.untraced` on `559` at `submission/FREEZE.md:24`, pre-existing frozen text).

## Taken from other lanes, not re-measured

Dependency audit result (0 advisories in the working tree), the legal reading of art. 47 § 1º I and of `dev_T6_0002`, prompt-hash reproducibility (32/32 and 1,760/1,760), commit-date bounds 2026-11-25 to 2026-11-27, xlsx/NF-e/serverless/scenario-rounding status. Each is attributed to its report in the draft. Unit, end-to-end and static-fallback counts are quoted from the freeze note and the regrade.

## Inferences

- `dpl_2SDyvqbT…` is the deployment of documentation commit `9de366f`. Supported by the freeze note's last paragraph and unchanged served artifacts; Vercel was not queried.
- The VM clock may be unreliable at minute precision (a 240 s sleep and several minutes of work spanned about 8 minutes of clock). Minute-level times in the docs are stated as approximate.

## Dead ends / unavailable

- Hackathon name, track, deadline, form, team, contact, judging criteria: not in the repo, the wiki, the regrade or the orchestrator state. Left operator-required.
- GitHub CI status for `9de366f`: unauthenticated API returned 403; no token used (secrets not read).
- No report from performance, accessibility, video, duel-interface, core-rebrand or hygiene lanes existed when I finished; the draft says "not measured" / "not audited" / "does not exist" for those.

## Integration risks (orchestrator action)

1. **Rebrand versus the repo's own gate.** `scripts/compliance/config.json` lines 5–8 define an error-level `private-marks` pattern on the parent-brand name, justified by the `PROVENANCE.md` data policy ("no … marks"). `run_all.py --release` in the working tree: 203 errors — 170 `swarm/brand`, 17 `swarm/wiki2`, 13 `swarm/somi_regrade_swarm.py`, 1 `src/modules/duel/duel.module.css:2` (a CSS comment naming the parent brand), 1 `tsconfig.tsbuildinfo`, 1 `artifact.unlisted` on `public/data/prompt-materials.json`. `npm run validate` cannot pass until: the parent-brand word is kept out of shipped files or the policy and gate are changed deliberately; `swarm/brand` is excluded from `tsconfig.json` and from the gate walk or left uncommitted; and the compliance artifact gate learns `supplementary_artifacts`. The submission names only "Somi Fiscal". This report avoids the word for the same reason.
2. **Two states.** Production serves the old artifacts; the draft documents both and must be collapsed to one after deploy (checklist I1, I11). The manifest hash changes on every export, so the working-tree manifest hash in the draft and addendum goes stale on any rerun.
3. **`prompt-materials.json` publishes private-repo prompt scaffolding.** `PROVENANCE.md` grants redistribution of three engine files only. Operator decision O14.
4. **Deployed page still shows the tolerance figure as "acerto piloto"** and twelve unannotated examples including `dev_T6_0002` as a model error. The draft states both as defects of the deployed page; delete those bullets only after the interface change ships.
5. **Stale text outside my ownership** now that the replay has 16 examples and a strict primary metric: `evals/curation-notes.md`, `validation/evidence-audit.md`, `docs/video/final-demo-script.md`, `README.md`, and any narration.
6. **Do not claim xlsx, NF-e, a narrated video, performance or accessibility results** in the submission until the corresponding lane's output is integrated and checked. The draft currently claims none.
7. `submission/verify_hashes.py` will be scanned by the compliance gates as product-tier text; it passes now.
