# duel-ui-upgrade — report

Lane: implementation. Wrote only `src/modules/duel/**` and this file. No commit, no install, no artifact regeneration.

## Files

- `src/modules/duel/DuelReplayPanel.tsx` — rewritten (props unchanged: `replay`, `artifactSha256`, `initialTaskId`, `className`).
- `src/modules/duel/provenance.ts` — new. Tolerant readers for optional artifact fields.
- `src/modules/duel/duelMath.ts` — new verdict `within_tolerance`; `evaluateSide` / `tallyReplay` take an optional tolerance; `strictCount`, `toleranceCount`.
- `src/modules/duel/copy.ts` — all pt-BR copy, extended.
- `src/modules/duel/duel.module.css` — restyled.
- `src/modules/duel/provenance.test.ts` (new), `DuelReplayPanel.test.tsx` (rewritten). `duelMath.test.ts` and `index.ts` untouched.

## Verified facts

- `npx vitest run src/modules/duel`: 3 files, 34 tests, all pass, against `public/data/duel-replay.json` sha256 `7ad8a1d986216e996c5d20637f3956357d78c95a1b50e41efd8bb75af14efdd6` (schema 1.1.0, 16 examples, written by artifact-eval-upgrade while I was working).
- `npx tsc --noEmit`: 0 errors in `src/modules/duel`.
- The panel's own count over the 16 rows equals the exporter's `curation.displayed.tally`, and every side's recorded `centavo_exact` / `within_tolerance` equals the recomputed verdict (asserted in `provenance.test.ts`).
- Tolerance is read from the artifact (`accuracy_tolerance_brl` = `0.05`), never hardcoded. Upstream definition: `contabench/src/contabench/eval/loss.py` l.375 and l.446.
- No run date is displayed: the artifact has `run_dates.status = "not_recorded_upstream"` and `source_runs[].run_date = null`. A non-string value is never read as a date (tested).

## What the panel now shows

1. **Strict metric first.** Count table columns, in order: exato ao centavo · não exato, dentro de ± R$ 0,05 · errado · sem valor comparável · itens. Columns are disjoint. The tolerance column and per-card tolerance row exist only when the artifact declares a tolerance; the header names the field it came from. A near miss gets its own verdict ("Não exato; dentro da tolerância", mark ≈) and never counts as exact.
2. **Scopes.** Displayed examples (counted on screen), each curation tier, and the 60-item source pool (the last two as recorded by the exporter, labelled as such). A warning appears if the exporter's displayed tally disagrees with the screen's.
3. **Provenance header.** Model, split, seed, prompt variant, status, run date ("não registrada na origem" + status code), tolerance + field, prompt-hash reproduction (`n_hashes_verified`, link to `data/prompt-materials.json`), artifact sha256. The exporter's run-date note and prompt-reproduction note are shown verbatim (`lang="en"`), with the limit that recomputing a hash does not prove what the provider received.
4. **Per arm.** Signed centavo error, tolerance in/out, self-declared confidence (labelled as not calibrated), `finish_reason` (plus a note when it is `length`), run date status, git commit bounds of the raw answer file labelled as bounds and not run dates, full prompt sha256, raw output with character count, truncation warning if `raw_text_truncated_for_display`, token/attempt fields and the `source_runs` record (paths + sha256) under their artifact keys.
5. **Curation and contestability.** Per example: tier (pt-BR label + code + artifact definition), `notes_pt` verbatim, flags with their artifact definitions, `reviewed_by_tax_professional`. Tier `contestable_premise` gets the heading "Contestabilidade jurídica" and a line saying the notes are not legal advice and the reference is not settled law. The picker tags such examples "contestável" and low-information ones by tier. Replay-level selection rule and disclaimer are shown open by default.
6. **Nothing hidden by name.** Any replay, example or side key outside the base schema that has no dedicated place is rendered verbatim under its key ("Outros campos…").
7. **Fallback for an artifact without curation** (schema 1.0.0 shape): two screen-derived notes, labelled as derived and not legal review — zero engine reference, and the art. 47 premise rule in the proof. They are suppressed when the artifact carries curation.
8. Header caveat keeps "Gravado, não ao vivo" and adds that the engine reference is contabench output under each task's premises, not legal advice nor the only reading of the law.

## Brand

Hairline structure, 6 px radius, no coloured card bands, no pills, no gradients; state is a text mark plus label; wrong answers are drawn in ink, not red; tabular numerals; mono for ids and hashes; sentence case; no exclamation marks. Colours derive from `currentColor` and use shell tokens `--line`, `--line-strong`, `--ok-text`, `--warn-text`, `--font-mono` when defined (fallbacks: `--accent-strong`/`#246e3a`, `--amber`/`#875814`). Satoshi is inherited from the shell; this module sets no font family.

## Not verified

- No browser render, screenshot, e2e, axe or contrast measurement was run by this lane. Visual result on the new paper shell and on the current dark shell is unverified.
- `npm run validate`, `next build` and Playwright were not run.
- The `data/prompt-materials.json` link was not clicked; it is a relative href that relies on `trailingSlash: true` (`next.config.ts`).

## Dead ends

- In-browser recomputation of `prompt_sha256` was not built: it would need the 48 kB statute context loaded at runtime. The panel reports the exporter's verification instead.
- Translating exporter notes (English) was rejected; they are shown verbatim so the screen cannot drift from the artifact.

## Integration risks / actions for the orchestrator

1. `npx tsc --noEmit` reports 22 errors, all under `swarm/brand/somi-lp/**` (missing modules such as `framer-motion`). `npm run validate` will fail at typecheck until `swarm/` is excluded in `tsconfig.json` or removed.
2. `src/lib/types.ts` still lacks the 1.1.0 fields; this module reads them through `provenance.ts` casts, so it compiles either way. If types are extended, nothing here needs to change.
3. `scripts/compliance/check_forbidden_claims.py` gives two WARNINGs (not errors) in this module: `claim.live-model-run` at `copy.ts:16` (the sentence says nothing here is live inference) and `claim.every-centavo` at `copy.ts:105` ("centavo a centavo", pre-existing copy describing one example's equality). Both are negations or per-example statements; allowlist or reword as preferred.
4. `tests/e2e/golden-path.spec.ts` was not run. It should still match: task ids remain in picker buttons, `data-testid="duel-replay-panel"`, model id, "gravado", signed errors, and the unparseable sentence are all kept. The tally moved from sentences to a table under the same `data-testid="duel-tally"`.
5. The intro paragraph in `src/components/core/ProductApp.tsx` l.51 duplicates the panel's caveat; core-rebrand may trim it.
6. If core-rebrand defines `--line` / `--line-strong` with different meaning than the cockpit tokens, the panel's hairlines follow them.
7. Exporter notes contain amounts formatted `R$ 59.20` (dot decimal); shown verbatim. Reformatting belongs to the exporter.
