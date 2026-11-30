# Storyboard and shot list — variant C (superseded)

Status: superseded. Do not record from this file and do not quote it.

The current script is `docs/video/final-demo-script.md`. It was written against the shipped interface and is the only script to record from.

## What this was

Shot list, terminal fallbacks and capture checklist for variant C (`docs/video/script-c.md`). It was one of three exploratory drafts written in parallel before the interface was built.

## Why it is retired

- Written before the interface existed; screen directions describe required behaviour, not the shipped UI.
- Shot contents (card ids, tallies, list lengths) were specified from an earlier export. The current hashes are in `public/data/artifact-manifest.json`.
- Uses the coverage label `Conferido com Receita`. The shipped label is `Método comparado com Receita`.
- Every shot follows the beats of variant C, whose claim ledger no longer matches the artifacts (see `docs/video/script-c.md`).
- Its pre-record checklist requires `docs/video/check_script_c_claims.py` to pass; that checker now fails against the current artifacts.
- Records a replay digest observed once on a build machine; it was not re-measured for the current artifacts.

## Where the full text is

The draft is kept in git history, unchanged, and is not deleted.

| Field | Value |
|---|---|
| Last commit holding the full text | `9de366f454ebc58b65c4170b49d83fb0197d455a` |
| Git blob | `b76d300d6566ced39188f039560d4012497b837f` |
| sha256 of the full text | `cea37762ace93ac3da19dd6961ced72a516e85e9ae44343d2538fa0eb6c1e6e0` |

```bash
git show 9de366f454ebc58b65c4170b49d83fb0197d455a:docs/video/storyboard.md
git show 9de366f454ebc58b65c4170b49d83fb0197d455a:docs/video/storyboard.md | sha256sum
```

## If you reuse an idea from it

Take the wording rules from the "Required framing" section of `docs/video/final-demo-script.md`, and take every number from the current `public/data/*.json`, never from the retired draft.
