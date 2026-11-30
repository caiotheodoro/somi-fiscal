# duel-brand-polish — report

Lane: implementation. Wrote only `src/modules/duel/{copy.ts,duel.module.css,DuelReplayPanel.tsx}` and this file. No commit, no install, no artifact regeneration, no server started. Builds on `swarm/wiki2/duel-ui-upgrade.md`; nothing that lane rendered was removed.

## Changes

`src/modules/duel/duel.module.css` (sha256 `3e2f84e7…d23c11`)
- Cockpit tokens from `swarm/brand/guide/lp-system/01-design-system-and-tokens.md` §1.4 are now read when the shell defines them: `--surface` (engine card, raw blocks, hover), `--surface-3` (selected example), `--fg-2` (secondary text), `--fg-3` (ledger labels, table header), `--line`, `--line-strong`. Each keeps its `currentColor`-derived fallback, so the panel is unchanged in kind on the present dark shell.
- Provenance header is a hairline ledger: label over value, strong rule on top, one hairline per cell, `auto-fill` columns of at least 15rem (4 columns at 1280 px, 1 at 390 px). Before, it was a wrapped inline run.
- Count table: numeric columns right-aligned, header and arm cells no longer wrap, max width 68rem, horizontal scroll wrapper kept.
- Cards 8px radius (Lime "results"), controls and tables stay 6px. Amounts and the title get `-0.01em` tracking; tabular numerals unchanged.
- No font family (other than the mono token), no `#ff3333`, no gradient, no animation or transition in this file.

`src/modules/duel/copy.ts` (sha256 `1e0c5f25…2b76a8`)
- Caveat: "Este painel não chama modelo algum: mostra o registro gravado, não inferência ao vivo. Poucos exemplos reproduzidos não são nota de benchmark nem resultado confirmatório." Lead "Gravado, não ao vivo." kept.
- `ERROR_EXACT`: "Igual ao valor do motor neste exemplo, sem diferença de centavo" (was "centavo a centavo").
- "hasheado" → "usado no cálculo do hash". Labels "Split"/"Seed" → "Partição (split)" / "Semente (seed)".
- New `PREMISE_PROOF_TITLE`; the string was hardcoded in the component with an em dash. Meaning unchanged: scenario premise, not split payment in operation.

`src/modules/duel/DuelReplayPanel.tsx` (sha256 `0861dde7…6ff9e6`)
- Uses `C.PREMISE_PROOF_TITLE`. Mark for an unparseable answer is `?` instead of `!`. No structural, prop, `data-testid` or logic change.

## Verified facts

- `npx vitest run src/modules/duel`: 3 files, 34 tests, pass. Artifact `public/data/duel-replay.json` sha256 `7ad8a1d986216e996c5d20637f3956357d78c95a1b50e41efd8bb75af14efdd6`, not touched.
- `npx tsc --noEmit`: 0 errors outside `swarm/`, 0 in `src/modules/duel`.
- `python3 scripts/compliance/check_forbidden_claims.py`: 0 findings at warning level or above in `src/modules/duel` (before: `claim.live-model-run` at `copy.ts:16`, `claim.every-centavo` at `copy.ts:105`).
- Rendered in headless Chrome through an esbuild harness outside the repo (`/tmp/duel-harness`, real component, real artifact, CSS module compiled with `local-css`), on a paper shell with the cockpit tokens and Satoshi from `swarm/brand/somi-lp/src/fonts`, and on a shell with the current dark `globals.css` variables. No page errors. `scrollWidth == clientWidth` at 1280, 768 and 390 px (no horizontal page overflow). Page heights on paper, default example: 2583 px at 1280, 3787 px at 768, 5120 px at 390 (before the polish: 2490 at 1280, 5201 at 390).
- Examples inspected by eye: `dev_T6_0000` (both wrong), `dev_T6_0007` (near miss), `dev_T6_0008` (contestable premise, unparseable closed-book with `finish_reason length`). Raw output, prompt hash, commit bounds, run-date status, curation notes and legal-contestability block all still render.
- Contrast computed from the guide's hex values (WCAG formula, not a browser audit): `--fg-2` 9.48:1 on page, 8.91 on surface; `--fg-3` 6.05 on page, 5.68 on surface, 4.86 on surface-3; fallback green `#246e3a` 6.20 on page; fallback amber `#875814` 6.07 on page. `--line-strong` on page is 3.72:1 and is used for rules only.

## Inferences

- On the future paper shell the panel will pick up the cockpit tokens only if core-rebrand names them as in guide §1.4. If it uses other names, the fallbacks apply and the panel still reads correctly, with slightly cooler greys.
- `--ok-text` and `--warn-text` are not names from the guide; they were introduced by duel-ui-upgrade as optional hooks. Fallbacks apply until someone defines them.

## Not verified

- Not rendered inside the real Next app; `next build`, `npm run validate`, Playwright e2e and axe were not run by this lane. `tests/e2e/golden-path.spec.ts` matches on "gravado", the model id, task ids and amounts, all of which are unchanged, but that is by reading the spec, not by running it.
- Dark-shell contrast was judged by eye only.
- Satoshi licence status is unknown to this lane; the module does not load or reference the font.

## Dead ends

- A dev server for an in-app screenshot was not started: other lanes may be building into `.next`, and the shell is being rebranded concurrently.
- Renaming the title away from "duelo" was considered and dropped: the e2e scope finder and the shell nav key on it, and the title already says "gravado".
- Exporter notes stay in English, verbatim (`lang="en"`). Translating them in the UI would let the screen drift from the artifact.

## Integration risks for the orchestrator

1. If core-rebrand defines `--surface`, `--surface-3`, `--fg-2` or `--fg-3` with a meaning different from guide §1.4, the panel inherits it. Check the panel after the shell lands.
2. If the shell stays dark and also defines `--fg-2`/`--fg-3` as dark inks, secondary text in the panel would lose contrast. Not the case today (`src/app/globals.css` defines none of them).
3. Copy constants changed text; any doc, video script or test outside this module that quotes the old caveat sentence or "centavo a centavo" from the duel panel is now stale. None found in `tests/e2e/*.ts`.
4. `src/components/core/ProductApp.tsx` l.51 still has its own intro paragraph above the panel that overlaps the caveat (already flagged by duel-ui-upgrade).
