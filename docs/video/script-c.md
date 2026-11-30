# Video script — variant C (superseded)

Status: superseded. Do not record from this file and do not quote it.

The current script is `docs/video/final-demo-script.md`. It was written against the shipped interface and is the only script to record from.

## What this was

English narration draft, "Don't trust the narrator. Check the receipt.": engine, proof graph, Receita receipt, recorded replay, with a claim ledger. It was one of three exploratory drafts written in parallel before the interface was built.

## Why it is retired

- Written before the interface existed; screen directions describe required behaviour, not the shipped UI.
- Pins artifact hashes from an earlier export. The current hashes are in `public/data/artifact-manifest.json`.
- Uses the coverage label `Conferido com Receita`. The shipped label is `Método comparado com Receita`.
- Its claim ledger no longer matches the artifacts. `python3 docs/video/check_script_c_claims.py`, run in the working tree on 2026-11-30, reports failed checks: four artifact hashes (each checked twice), the coverage label above, the length of the receipt's not-covered list, the replay card count and the with-statute exact count.
- States replay tallies for the earlier, smaller replay set.
- Contained a machine-local absolute path and an upstream engine source line that this repository cannot show.

## Where the full text is

The draft is kept in git history, unchanged, and is not deleted.

| Field | Value |
|---|---|
| Last commit holding the full text | `9de366f454ebc58b65c4170b49d83fb0197d455a` |
| Git blob | `9f42a61fafd509cb14d1e3478998c09a5e3eaee0` |
| sha256 of the full text | `d9d50777f6b38c9f97b1d2b4e37050dc97f30d02c6f253ba3a34517670651069` |

```bash
git show 9de366f454ebc58b65c4170b49d83fb0197d455a:docs/video/script-c.md
git show 9de366f454ebc58b65c4170b49d83fb0197d455a:docs/video/script-c.md | sha256sum
```

## If you reuse an idea from it

Take the wording rules from the "Required framing" section of `docs/video/final-demo-script.md`, and take every number from the current `public/data/*.json`, never from the retired draft.
