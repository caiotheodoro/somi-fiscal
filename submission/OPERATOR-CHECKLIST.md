# Submission checklist — what only the operator or the integrator can fill

Written 2026-11-30. Two kinds of open item, kept apart:

- **Operator-required**: the information is not in the repository or on the build machine. Nobody should guess it.
- **Integrator TODO**: the information is expected from another work lane of the current hardening pass and had not been reported when this was written.

Each row names where the value goes in `submission/submission-draft.md`.

## Operator-required

| # | Field | Section in the draft | Why it cannot be filled from the repository |
|---|---|---|---|
| O1 | Hackathon / event name | Event and team | No file names the event; `PROVENANCE.md` says only "hackathon submission" |
| O2 | Track or category | Event and team | No track list or judging criteria in the repository |
| O3 | Deadline and submission form URL | Event and team | Not recorded |
| O4 | Team name | Event and team | Not recorded |
| O5 | Team members and roles | Event and team | Only the GitHub account `caiotheodoro` appears, as owner of the remote |
| O6 | Contact e-mail | Event and team | Must be supplied on purpose; not to be copied from git metadata |
| O7 | Public video URL | Video | No upload exists; hosting account and visibility are the operator's |
| O8 | Pre-existing code eligibility | Event and team | The engine predates this repository (`PROVENANCE.md`, "Engine and evidence provenance"); the event rules are not available here |
| O9 | Brand attribution | Open decisions, item 1 | Conflict between the rebrand and the "no parent-brand marks" data policy enforced by the `private-marks` gate |
| O10 | Upstream engine visibility and licence | Open decisions, item 2 | Owner decision; publication cannot be undone |
| O11 | Human tax/legal reviewer, if any | Not measured | No review has happened; a name, registration and date can only come from the reviewer |
| O12 | Model names as shown to judges | Model evidence | `opencode-go/deepseek-v4.1-flash`, `opencode-go/qwen3.8-flash`, `opencode-go/glm-5.3-flash` are copied verbatim from the artifact; confirm they are the names to present |
| O13 | Any event form fields beyond the above (category tags, demo slot, declarations) | — | Unknown without the form |
| O14 | Permission to publish `public/data/prompt-materials.json` | Model evidence, "Prompt hashes" | The file carries the system prompt and statute-arm scaffolding from the private upstream repository; `PROVENANCE.md` currently grants redistribution of three engine files only |

## Integrator TODO

State as of the lane reports present under `swarm/wiki2/` when this was written. "Reported" means a lane wrote it down, not that it is integrated, tested or deployed.

| # | Item | Section in the draft | Source | State |
|---|---|---|---|---|
| I1 | Final artifact hashes | Artifact hashes; new section in `submission/FREEZE.md` | `python3 submission/verify_hashes.py` after the final export and deploy | Working-tree hashes are in the draft, from `swarm/wiki2/artifact-eval-upgrade.md` and recomputed. The manifest hash changes on every export. Production still serves the old files |
| I2 | Scorecard label in the interface (strict figure primary, tolerance figure labelled) | Model evidence, "Deployed page" bullet | core interface lane; artifact report, integration item 4 | Artifact done; interface change not reported |
| I3 | Replay interface shows tier, flags and the note on `dev_T6_0002` | Recorded replay | duel interface lane | Artifact done; interface was mid-change, no report |
| I4 | Model run dates | Model evidence | `evals/model-run-provenance.md` | Closed: not recorded upstream; only commit-date bounds, 2026-11-25 to 2026-11-27. Folded into the draft |
| I5 | Reproducible prompt material | Model evidence | artifact report | Reported done in the working tree (`prompt-materials.json`). Needs O14 before shipping |
| I6 | Dependency advisories on the integrated tree | Measured elsewhere | `swarm/wiki2/dependency-upgrade.md` | Reported 0 advisories in the working tree; not deployed; `npm run validate` and end-to-end not run on the integrated tree |
| I7 | Production performance measurements | Measured elsewhere | performance lane | No report; draft says "not measured" |
| I8 | Accessibility audit result | Measured elsewhere | accessibility lane | No report; draft says "not audited" |
| I9 | Narrated video: file, duration, hash, human or synthetic voice | Video | video lane | No report; only the silent 57-second recording exists |
| I10 | Test counts for the integrated tree | Product verification | final verifier | Draft quotes the deployed-tree counts and says the working tree is not verified |
| I11 | New product commit and deployment identifier | Status paragraph; Links; `submission/FREEZE.md` | integrator after deploy | Current: `01c5491d…` and `dpl_2SDyvqbT4C1SuVoRiTFPCwGhhGP7` |
| I12 | Serverless / request-time comparison | Limitations | `validation/serverless-decision.md` | Closed: cut by decision. Folded in |
| I13 | xlsx and NF-e | Limitations | `validation/xlsx-decision.md`, `swarm/wiki2/nfe-completion.md` | Closed for now: xlsx writer exists but is not wired or opened in a spreadsheet application; NF-e stays hidden. Folded in. Change the draft only if either actually ships |
| I14 | Scenario Lab rounding note on screen | Limitations | `swarm/wiki2/scenario-rounding.md` | Reported done in the working tree; not deployed. Reword the limitation after deploy |
| I15 | Stale example count and accuracy wording elsewhere | — | owners of `evals/curation-notes.md`, `validation/evidence-audit.md`, `docs/video/final-demo-script.md`, `README.md` | Outside this lane. The replay now has sixteen examples and a strict primary metric; any text or narration saying twelve, or quoting the tolerance figure as accuracy, is stale |
| I16 | Rename `submission-draft.md` | — | integrator | Kept under its current name because `validation/evidence-audit.md` refers to it by path |

## Final pass before submitting

1. `python3 submission/verify_hashes.py` prints `result: PASS` against the final deployment. At the time of writing it fails, correctly: the working tree has regenerated artifacts that production does not serve yet.
2. `grep -n "operator-required\|Integrator TODO" submission/submission-draft.md` returns nothing, or only items consciously left open and stated as such to the judges.
3. `python3 scripts/compliance/run_all.py --release` reports 0 errors (see O9: it reports errors in the working tree at the time of writing, all under `swarm/` and none in `submission/`).
4. The video named in the draft is the one uploaded, and its narration says nothing the draft's Limitations section denies.
