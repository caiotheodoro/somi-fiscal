# contabench auditability: licence and visibility

Date of inspection: this swarm run, against `caiotheodoro/contabench` commit `9a708df74f5916ffdaad70efc75fec8c1f17c503` (tree `6941b13ab1346b6ea93768d32edab0aca0eced90`).

**Nothing was committed, pushed or published.** Two untracked draft files were written in the upstream working tree (`LICENSE`, `NOTICE`). Publication and the licence commit are left to the repository owner.

## 1. Verified facts

Upstream repository (`/home/ubuntu/repos/contabench`):

| Item | Value | How checked |
|---|---|---|
| Branch / HEAD | `main` @ `9a708df74f5916ffdaad70efc75fec8c1f17c503`, tracking `origin/main` | `git branch -vv` |
| Remote HEAD | same SHA for `HEAD` and `refs/heads/main` | `git ls-remote origin` |
| Remote | `github.com/caiotheodoro/contabench` (through the session git proxy) | `git remote -v` |
| Public visibility | `https://github.com/caiotheodoro/contabench` returns HTTP 404 unauthenticated; `https://github.com/caiotheodoro/somi-fiscal` returns 200 | `curl` |
| Working tree before this lane | tracked files clean; one untracked file, `uv.lock` | `git status --short` |
| Licence file at pinned commit | none (`LICENSE`, `NOTICE`, `COPYING` absent from `git ls-files`) | `git ls-files` |
| Declared licence at pinned commit | `pyproject.toml:7` — `license = { text = "Apache-2.0" }` | file read |
| Authorship | 18 commits, one author and committer (`Caio Theodoro`, GitHub noreply address), 2026-11-25 to 2026-11-27 | `git log` |
| Tags | none, locally or on the remote (`prereg-v1` does not exist yet) | `git tag`, `git ls-remote --tags` |
| Size | 122 tracked files, pack 2.78 MiB | `git count-objects` |
| Key-shaped strings | 0 matches in the full history diff and in the tree for common key patterns (`sk-`, `ghp_`, `github_pat_`, `hf_`, `AKIA`, private-key headers, `AIza`) | `git log -p --all \| grep -c` |
| API key handling | read from environment only (`CONTABENCH_API_KEY`, `OPENCODE_API_KEY` in `src/contabench/harness/api_runner.py`) | `git grep` |
| E-mail addresses in tree | one, the GitHub noreply address | `git grep` |

Third-party material upstream:

- The three Receita Federal calculator repositories pinned in `data/manifests/rfb_repos_manifest.json` each carry the same `LICENSE` at the pinned commit: MIT, "Copyright (c) 2026 Receita Federal do Brasil", sha256 `a7a1edfbccb25bddb31014c650df29d200bcebb894f2711b8d0311c4c5827790` (fetched from `raw.githubusercontent.com/ReceitaFederal/<repo>/<commit>/LICENSE`).
- No calculator source is tracked upstream; `scripts/pin_rfb_repos.sh` clones into an untracked directory. `data/tables/rfb_cclasstrib_verified.json` (121,174 bytes) is exported from RFB's SQL migrations per `DATA_SOURCES.md` S7/S11.
- `data/statutes/corpus.json` (250,987 bytes) and `data/cosit/ceclam_rulings.jsonl` (2,782,513 bytes) are official texts; `DATA_SOURCES.md:30` cites Lei 9.610/1998 art. 8, IV.
- `results/llm_runs/` and `results/t1_real/` hold raw model output (`raw_text`) from `opencode-go/deepseek-v4.1-flash`, `opencode-go/qwen3.8-flash`, `opencode-go/glm-5.3-flash`.

This repository (`somi-fiscal`):

- Public; `LICENSE` is Apache-2.0 (sha256 `16d9c0c70228762233f8217a66a825d3325229e994759aba5181428b92920ad2`, a 53-line reflowed text, not byte-identical to apache.org's).
- The three vendored files equal upstream at the pinned commit: `schema.py` `5ab394d0…05e7`, `rules/registry.py` `1f5bc005…d1ec`, `rules/transition.py` `bd5fdb93…aba0` (recomputed here; `transition.py` also compared with `git show HEAD:`).
- `PROVENANCE.md:11` grants redistribution of those three files only. `public/data/prompt-materials.json` (untracked in the working tree, about 59 kB) carries the upstream system prompt and compiled statute contexts and is not covered by that sentence (operator item O14).
- `scripts/compliance/check_provenance.py:287` emits the warning `license.upstream-missing` when the **pinned** commit has no licence file.
- `scripts/export_static_data.py:56` writes upstream `git rev-parse HEAD` into the artifacts and imports `contabench.generators.suite`, `contabench.rules.transition`, `contabench.schema`.

What a judge can and cannot do today:

- Can: read the three vendored files, recompute every hash in `PROVENANCE.md`, read the committed receipt and scorecard values.
- Cannot: clone upstream, rerun the exporter, rerun the Receita differential fuzz, or inspect the raw model answer files the scorecard cites.

## 2. Draft files written upstream (untracked, uncommitted)

| Path | sha256 | Content |
|---|---|---|
| `/home/ubuntu/repos/contabench/LICENSE` | `cfc7749b96f63bd31c3c42b5c471bf756814053e847c10f3eb003417bc523d30` | Apache-2.0 text as served by `https://www.apache.org/licenses/LICENSE-2.0.txt` (202 lines), unmodified |
| `/home/ubuntu/repos/contabench/NOTICE` | `2fc49de717f1a6efefc03ab131947e885e29f923d5e8331bb4111b9326fb66f2` | Copyright line, RFB MIT attribution with full MIT text, note on official texts, note that provider terms for model outputs are unreviewed |

Checks after writing: `git diff --quiet` passes (no tracked file changed, so every upstream hash in `PROVENANCE.md` still holds); `make privacy-gate` and `make check-no-tbd` print `clean`. The full `make validate` was not run (its `leak-probe` target rewrites a tracked manifest). `DATA_SOURCES.md` was not edited.

Two things in the draft `NOTICE` are the owner's to confirm: the copyright line (`Copyright 2026 Caio Theodoro`, taken from git authorship) and the choice of Apache-2.0 (taken from `pyproject.toml`). To discard the drafts: delete the two untracked files.

Caution for the integrator: `git add -A` in upstream would now pick up `LICENSE`, `NOTICE` and the pre-existing `uv.lock`.

## 3. What full publication would expose

Read from the tracked tree and history; none of this is secret material, but all of it becomes permanent once cloned.

1. The complete generator, including the `test_frozen` split (seed 999). `ISSUES.md` states `test_frozen` has never been scored, and the `prereg-v1` tag does not exist yet. Publishing before the tag and the confirmatory run changes the benchmark's contamination position.
2. All 18 commits of history. `ISSUES.md` item 12 records 13 partial run files added in `e65f8c9` and removed in `dc89a2d`; `e65f8c9` is still an ancestor of `HEAD`.
3. Raw third-party model outputs under `results/`. Provider terms on redistribution: not reviewed.
4. `data/manifests/cpa_blinded_pack.jsonl` (595,317 bytes), the pack meant for an independent accountant's blind review.
5. `ISSUES.md` and `DECISIONS.md`, which list open defects and corrections candidly. This is consistent with the "report the floor" rule but should be a conscious choice.
6. A local path with the owner's user name in `Makefile:4`.

## 4. Options, least to most irreversible

| # | Action | Exposes | Undo | Effect on judge auditability |
|---|---|---|---|---|
| A | Keep as is; state the limitation (already in `README.md:44`, `submission/FREEZE.md:53`, `submission/submission-draft.md:218`) | nothing | n/a | unchanged: hashes only |
| B | Owner commits the draft `LICENSE` and `NOTICE` to private upstream and pushes; repository stays private | nothing | revert commit while private | removes the licence ambiguity for anything copied from upstream; no rerun |
| C | Extend the owner's grant in `PROVENANCE.md` to name `public/data/prompt-materials.json` (and any other upstream-derived file shipped) | only what the product already ships | edit while unreleased | closes O14; no rerun |
| D | Give named judges read access to the private repository, or hand them a `git bundle` of `9a708df` on request | full repository, to named people | access revocable; copies are not | full rerun for those people |
| E | Public snapshot repository: commit 1 with exactly tree `6941b13a…ed90` (verifiable against the pin), commit 2 adding `LICENSE`/`NOTICE`; no history | items 1, 3, 4, 5, 6 of section 3 | none once cloned | full rerun for anyone |
| F | Flip `caiotheodoro/contabench` to public | everything in section 3, with history | none once cloned | full rerun; the pinned SHA resolves directly |

Notes on the options:

- **B and the pin.** A licence commit creates a new upstream SHA. The vendored files stay byte-identical, so `PROVENANCE.md` can cite the new commit as the licence source without re-exporting. Re-pinning instead would change the commit string inside `public/data/*.json` and therefore every artifact hash and the freeze evidence; the `license.upstream-missing` warning only clears on a re-pin. Not re-pinning is the smaller change.
- **B is still the owner's legal act.** A licence takes effect when the owner commits and distributes it. The drafts are not a grant.
- **E/F and the engine rule.** Neither adds a second tax engine; both publish the same one. A partial runnable copy inside `somi-fiscal` was considered and is not recommended: measured here, the three vendored files import and expose `evaluate_transition` when placed under a package named `contabench` with only `pydantic` installed, but the exporter also needs `contabench.generators.suite` and `results/`, so a "runnable subset" would grow into most of the repository and blur the single-source rule.
- **Event rules.** Whether judges require a public engine, and whether pre-existing private code is eligible, is not recorded in this repository (operator items O8, O10).

## 5. Recommendation

1. **Now, no exposure:** B and C. The owner reviews the two draft files, commits and pushes them to the still-private upstream, and the provenance lane rewrites `PROVENANCE.md:11` to cite that commit and to cover `prompt-materials.json`. Keep the pin at `9a708df`.
2. **Keep the stated limitation** in the submission text as it is: upstream private, judges cannot rerun.
3. **If a judge asks to rerun:** D, to named people.
4. **E or F only on the owner's explicit decision**, and preferably after `prereg-v1` is tagged and the `test_frozen` decision is made. If public access is wanted before that, E exposes less than F (no history) and stays verifiable through the tree hash.

## 6. Not verified

- Authenticated visibility setting of the upstream repository (the 404 is unauthenticated; no token was used).
- The event's rules on source availability and pre-existing code.
- Redistribution terms of the model provider for the raw outputs under `results/`.
- Whether Lei 9.610/1998 art. 8, IV covers the Ceclam ementas and RFB guidance excerpts as upstream assumes; no legal review has happened.
- Whether `Copyright 2026 Caio Theodoro` is the correct holder (employer or other claims are unknown here).
