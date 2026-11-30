# contabench-license (research lane)

Main output: `validation/contabench-auditability.md`. This file is the lane log.

## Verified facts
- Upstream `main` = `origin/main` = `9a708df74f5916ffdaad70efc75fec8c1f17c503` (tree `6941b13ab1346b6ea93768d32edab0aca0eced90`); `git ls-remote origin` agrees.
- `github.com/caiotheodoro/contabench` → HTTP 404 unauthenticated; `somi-fiscal` → 200.
- No `LICENSE`/`NOTICE` tracked at the pin; `pyproject.toml:7` declares `Apache-2.0`.
- 18 commits, single author/committer; no tags local or remote (`prereg-v1` absent).
- Secret-pattern scan: 0 matches in history diff and tree (patterns listed in the validation file).
- RFB calculators' `LICENSE` at the three pinned commits: MIT, "Copyright (c) 2026 Receita Federal do Brasil", sha256 `a7a1edfb…7790`.
- Vendored file hashes in `somi-fiscal/engine/contabench_vendored/` recomputed and equal to `PROVENANCE.md`.
- `ISSUES.md` item 12: partial run files remain in history (`e65f8c9` is an ancestor of HEAD).

## Changes made
- Created untracked `/home/ubuntu/repos/contabench/LICENSE` (sha256 `cfc7749b…3d30`, apache.org text) and `/home/ubuntu/repos/contabench/NOTICE` (sha256 `2fc49de7…66f2`).
- Created `validation/contabench-auditability.md` and this file.
- No commit, push, branch switch, tracked-file edit or visibility change. `DATA_SOURCES.md` untouched.

## Measurements
- After drafts: `git diff --quiet` passes; `make privacy-gate` clean; `make check-no-tbd` clean. Full `make validate` not run (leak-probe rewrites a tracked manifest).
- Three vendored files import and expose `evaluate_transition` under a package named `contabench` with pydantic only (tested in `/tmp/cbl/pk`, outside both repos).

## Inferences
- Apache-2.0 is the owner's intended licence (from `pyproject.toml`); copyright holder inferred from git authorship.
- Unauthenticated 404 means private, not absent, because the proxy remote resolves.

## Dead ends
- GitHub REST API unauthenticated: rate-limited, no visibility field obtained. No token used.
- `DATA_SOURCES.md` edit: skipped; any tracked edit would dirty the pinned tree for no audit gain, and the attribution fits in `NOTICE`.

## Integration risks
- `git add -A` upstream would now stage `LICENSE`, `NOTICE` and the pre-existing `uv.lock`.
- A licence commit upstream moves HEAD; `scripts/export_static_data.py:56` would then stamp the new SHA into all artifacts on the next export. Decide pin policy before regenerating.
- `scripts/compliance/check_provenance.py:287` keeps warning `license.upstream-missing` unless the pin moves to a commit with a licence file.
- `PROVENANCE.md:11` grant covers three files; `public/data/prompt-materials.json` is outside it (O14).

## Operator decisions
1. Approve and commit the draft licence files upstream (private).
2. Keep private / named-judge access / public snapshot / public repository. Recommendation: keep private now.
