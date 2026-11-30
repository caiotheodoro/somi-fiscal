# Video script — variant B (superseded)

Status: superseded. Do not record from this file and do not quote it.

The current script is `docs/video/final-demo-script.md`. It was written against the shipped interface and is the only script to record from.

## What this was

Portuguese narration draft built around the line "A IA explica; quem calcula é o motor", with a short cut. It was one of three exploratory drafts written in parallel before the interface was built.

## Why it is retired

- Written before the interface existed; screen directions describe required behaviour, not the shipped UI.
- Pins artifact hashes from an earlier export. The current hashes are in `public/data/artifact-manifest.json`.
- Uses the coverage label `Conferido com Receita`. The shipped label is `Método comparado com Receita`.
- Built on the tagline "A IA explica; quem calcula é o motor". The shipped line is "Quem calcula é o motor; o modelo é só comparado com ele"; the product does not use a model to explain.
- Speaks rounded amounts and derived sums that appear in no artifact field.
- Cites an upstream engine source line that this repository cannot show.

## Where the full text is

The draft is kept in git history, unchanged, and is not deleted.

| Field | Value |
|---|---|
| Last commit holding the full text | `9de366f454ebc58b65c4170b49d83fb0197d455a` |
| Git blob | `0e586ea1b45548855a78f95dd9da6285f9104a70` |
| sha256 of the full text | `657b31d0e11d8250249670c92ef62287ba2907a598d1902f07bef66310d234f0` |

```bash
git show 9de366f454ebc58b65c4170b49d83fb0197d455a:docs/video/script-b.md
git show 9de366f454ebc58b65c4170b49d83fb0197d455a:docs/video/script-b.md | sha256sum
```

## If you reuse an idea from it

Take the wording rules from the "Required framing" section of `docs/video/final-demo-script.md`, and take every number from the current `public/data/*.json`, never from the retired draft.
