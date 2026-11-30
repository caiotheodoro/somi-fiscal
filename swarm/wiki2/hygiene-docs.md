# hygiene-docs — lane report

Lane: implementation. Working tree on `main` at `9de366f454ebc58b65c4170b49d83fb0197d455a` plus other lanes' uncommitted edits. Nothing committed, no file deleted, no install, no branch switch.

## Changes made (5 files)

| File | Change |
|---|---|
| `docs/video/script-a.md` | Replaced the 359-line exploratory draft with a superseded notice |
| `docs/video/script-b.md` | Same (was 187 lines) |
| `docs/video/script-c.md` | Same (was 80 lines) |
| `docs/video/storyboard.md` | Same (was 138 lines) |
| `README.md` | Removed the machine-local Chrome path and the transcribed test counts; added a "Demo video script" pointer |

Each superseded notice states: status, the current script (`docs/video/final-demo-script.md`), what the draft was, the specific reasons it is stale, and how to retrieve the full text (commit, git blob, sha256, `git show` command).

### Evidence retention for the retired drafts

All four were tracked and unmodified at HEAD before the edit (`git hash-object` equalled `git rev-parse HEAD:<path>`). `git show 9de366f…:<path> | sha256sum` was re-run after the edit and matches the hash written in each notice.

| File | Git blob at `9de366f` | sha256 of full text |
|---|---|---|
| `docs/video/script-a.md` | `3ed7fe49a83cd0c4e08c9930455b4bae4cc276e9` | `fe46dd978d33c683ecac4021d4d924fa4d4bdc1ccf93b86b62aad5fe2356dcd2` |
| `docs/video/script-b.md` | `0e586ea1b45548855a78f95dd9da6285f9104a70` | `657b31d0e11d8250249670c92ef62287ba2907a598d1902f07bef66310d234f0` |
| `docs/video/script-c.md` | `9f42a61fafd509cb14d1e3478998c09a5e3eaee0` | `d9d50777f6b38c9f97b1d2b4e37050dc97f30d02c6f253ba3a34517670651069` |
| `docs/video/storyboard.md` | `b76d300d6566ced39188f039560d4012497b837f` | `cea37762ace93ac3da19dd6961ced72a516e85e9ae44343d2538fa0eb6c1e6e0` |

Retrieval depends on commit `9de366f` staying reachable. If history is ever squashed or rewritten, the full text is lost unless it is exported first.

### README edits

- `README.md` "Verify locally": `PLAYWRIGHT_CHROME_PATH=/home/ubuntu/.local/bin/google-chrome npm run test:e2e` became `npm run test:e2e`, with a sentence saying to set `PLAYWRIGHT_CHROME_PATH` when Playwright has no browser. Basis: `playwright.config.ts` line 17 reads that variable only if set; lines 21–28 serve `out/`, so the README now says to run e2e after `npm run validate`.
- Removed "559 unit tests" and "32 passing end-to-end tests". Other lanes are changing the suites in this same tree, so both counts were about to be wrong. README now points to `submission/FREEZE.md` for the counts at freeze.
- Added a short section naming `docs/video/final-demo-script.md` as the only current script.
- Not changed: tagline, "What it is / is not", evidence boundary numbers, engine and provenance paragraph, licence.

## Measurements

`python3 scripts/compliance/run_all.py --json`, same tree, before and after this lane's edits (minutes apart; other lanes were writing concurrently, so totals outside my files can drift):

| | errors | warnings | info |
|---|---:|---:|---:|
| Before | 203 | 91 | 231 |
| After | 203 | 58 | 206 |

Findings (non-info) in this lane's five files: 33 before, 0 after.

A third run a few minutes later, after this report was written, gave 203 errors / 61 warnings / 208 info with still 0 findings in this lane's files and this report; the 3 extra warnings come from files other lanes were editing and were not traced.

| File | Before | Rules |
|---|---:|---|
| `docs/video/script-a.md` | 17 | `number.untraced` |
| `docs/video/script-b.md` | 8 | `number.untraced` |
| `docs/video/script-c.md` | 4 | 3 `number.untraced`, 1 `private.absolute-path` |
| `docs/video/storyboard.md` | 2 | `number.untraced` |
| `README.md` | 2 | 1 `number.untraced` (`559`), 1 `private.absolute-path` |

Not run by this lane: `npm run validate`, unit tests, build, e2e. The edits are Markdown only; no test or script in `tests/`, `src/` or `scripts/` reads the four video files (grep). `scripts/compliance/check_provenance.py` lines 115–119 require README to mention the licence and link `PROVENANCE.md`; both are still present and the provenance gate raises no README finding.

## Verified facts

- The compliance gate currently **fails**: 203 errors. None are in this lane's files. Breakdown after my edits:
  - 200 × `private.mark.<parent-brand>` — `swarm/brand/` 169, `swarm/wiki2/` 17, `swarm/somi_regrade_swarm.py` 13, `src/modules/duel/duel.module.css:2` 1, `tsconfig.tsbuildinfo` 1 (the last likely mirrors a path; not inspected).
  - 1 × `identity.cnpj-outside-synthetic-block` under `swarm/brand/`.
  - 1 × `artifact.unlisted` — `public/data/prompt-materials.json` is under `supplementary_artifacts` in the manifest, not `artifacts`, and the gate does not read that key.
- `scripts/compliance/config.json` defines the parent brand name as a private mark at severity `error` (its `why` field cites the PROVENANCE.md data policy against that mark). This is in direct conflict with the rebrand mandate. `swarm/` is a discussion root for the claims and numbers gates only; the private-marks gate does not cap it.
- `python3 scripts/compliance/test_gates.py`: 24 tests, 1 failure (`CleanCopy.test_unplanted_copy_has_no_errors`, caused by the same `artifact.unlisted`), 1 skipped. Not caused by this lane.
- `python3 docs/video/check_script_c_claims.py` against the current artifacts: 40 passed, 12 failed — four artifact hashes (each checked twice: file and manifest), the 2029 coverage chip label (`Método comparado com Receita` vs expected `Conferido com Receita`), `not_covered` length 6 vs 5, replay card count 16 vs 12, with-statute exact count 14 vs 10. This is the measured basis for calling variant C stale.
- `docs/video/final-demo-script.md` pins `presets.json` `82d9d7c6…fc15` and `evidence.json` `a7e1240e…f79e`; both equal the current `sha256sum` of those files. It quotes no replay count.
- Current `public/data` hashes (in flux; another lane owns them): `duel-replay.json` `7ad8a1d9…fdd6`, `eval-scorecard.json` `de4262c0…c38e`, `scenario-vectors.json` `b6c820e9…1e97`, `prompt-materials.json` `64dba5c2…aee8`.

## Remaining warnings (58), none in this lane's files

| Count | Rule | Where | Note |
|---:|---|---|---|
| 11 + 3 | `identity.email` | `tests/unit`, `src/modules` (NF-e) | Synthetic fixtures; NF-e lane |
| 4 + 4 | `identity.cpf` | `tests/unit`, `src/modules` | Same |
| 9 | `number.untraced` | `docs/legal/` (`claim-matrix.md` 7, `lc214-primary.md` 1, `split-payment.md` 1) | Legal research notes; not in my ownership |
| 7 | forbidden-claims rules | `docs/legal/lc214-primary.md` (6), elsewhere 1 each in `src/modules`, `tests/` | Policy text quoting the forbidden shapes |
| 12 | `private.absolute-path` | `validation/` | See below |
| 1 | `private.absolute-path` | `evals/model-run-provenance.md:260` | model-provenance lane |
| 1 | `private.absolute-path` | `scripts/export_static_data.py:20` | Root cause; artifact lane |
| 1 | `number.untraced` | `submission/FREEZE.md:24` (`559`) | Submission lane; will also be stale once suites change |
| 1 | `license.upstream-missing` | `engine/VENDORED_PROVENANCE.json` | Needs an upstream licence decision |
| rest | claims in `src/modules`, `tests/` | | Owning lanes |

### `validation/` absolute paths — left untouched on purpose

I read my ownership as the five listed files plus hygiene reports, so I did not edit other validation reports. Exact locations for whoever owns them:

- `validation/evidence-audit.md` lines 5, 7, 106, 151, 153, 155, 156 — method notes and a command block. Safe rewrite: repository-relative paths and `../contabench` for the sibling checkout.
- `validation/performance-final.md` lines 273, 345 — embedded measurement script (performance lane, file is new and untracked). Rewrite to `require('playwright-core')` and `process.env.PLAYWRIGHT_CHROME_PATH`.
- `validation/adversarial-deletion.md:87`, `validation/deployment-notes.md:167`, `validation/performance-plan.md:110` — these three **are the finding**: they report that `scripts/export_static_data.py` hardcodes the engine path. Rewording them would weaken evidence. They go stale only when `scripts/export_static_data.py:20` is fixed (for example an environment variable with `../contabench` as default).

## Inferences (not verified)

- The `tsconfig.tsbuildinfo` brand-mark hit is probably a build cache entry; the file is tracked or at least scanned. I did not open it.
- Retiring the drafts should not affect the video-production lane, since `final-demo-script.md` already declared them superseded; I did not confirm what that lane reads.

## Dead ends

- Suppressing the 30 number warnings with `compliance-allow:` comments while keeping the draft text: rejected. It would hide warnings while leaving stale tallies, labels and hashes readable in the tree.
- Moving drafts to an archive directory: rejected. It creates files outside ownership, and the gates walk the whole tree, so the warnings would move rather than go.
- Fixing `docs/video/check_script_c_claims.py`: outside ownership.

## Integration risks

This report writes "parent brand" instead of the name so that it does not add errors to the gate it describes.

1. **Brand mark gate vs rebrand.** Any file outside `swarm/` that gains the parent brand name becomes a compliance error, and `swarm/brand/` already produces 170. `npm run validate` fails until the orchestrator decides: change the `private_marks` policy in `scripts/compliance/config.json` and `PROVENANCE.md` together, or exclude `swarm/brand/` and keep the mark out of product files. I kept the word out of `README.md` and the four notices.
2. **`prompt-materials.json` unlisted** fails both `run_all.py` and `test_gates.py`. Needs either an `artifacts` entry in the manifest or gate support for `supplementary_artifacts`.
3. **`docs/video/check_script_c_claims.py` is now an orphan** that checks a retired script and exits 1. Retire it with a header note, or delete it at integration.
4. **`submission/OPERATOR-CHECKLIST.md` item I15** names `README.md` as possibly holding a stale example count or tolerance-as-accuracy wording. Checked: README contains neither. `final-demo-script.md` does not state a replay count either, but its duel beat does not mention the new strict metric; its owner should review.
5. **README no longer carries test counts.** If the orchestrator wants counts back, take them from a committed artifact after the final run, not by hand.
6. **History rewrite** would break the retrieval commands in the four notices.
