# Video script — variant A (superseded)

Status: superseded. Do not record from this file and do not quote it.

The current script is `docs/video/final-demo-script.md`. It was written against the shipped interface and is the only script to record from.

## What this was

Portuguese narration draft, "Clareza da transição": one preset walked year by year with proof and limits. It was one of three exploratory drafts written in parallel before the interface was built.

## Why it is retired

- Written before the interface existed; screen directions describe required behaviour, not the shipped UI.
- Pins artifact hashes from an earlier export. The current hashes are in `public/data/artifact-manifest.json`.
- Uses the coverage label `Conferido com Receita`. The shipped label is `Método comparado com Receita`.
- Carries unresolved `[UI-TBD]` button and tab labels.
- Uses the tagline "A IA explica; quem calcula é o motor". The shipped line is "Quem calcula é o motor; o modelo é só comparado com ele".
- Its pacing table (words per second per segment) was measured on narration text that is no longer the recorded text.

## Where the full text is

The draft is kept in git history, unchanged, and is not deleted.

| Field | Value |
|---|---|
| Last commit holding the full text | `9de366f454ebc58b65c4170b49d83fb0197d455a` |
| Git blob | `3ed7fe49a83cd0c4e08c9930455b4bae4cc276e9` |
| sha256 of the full text | `fe46dd978d33c683ecac4021d4d924fa4d4bdc1ccf93b86b62aad5fe2356dcd2` |

```bash
git show 9de366f454ebc58b65c4170b49d83fb0197d455a:docs/video/script-a.md
git show 9de366f454ebc58b65c4170b49d83fb0197d455a:docs/video/script-a.md | sha256sum
```

## If you reuse an idea from it

Take the wording rules from the "Required framing" section of `docs/video/final-demo-script.md`, and take every number from the current `public/data/*.json`, never from the retired draft.
