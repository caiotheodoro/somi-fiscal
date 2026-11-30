# core-rebrand — report

Lane: implementation. Wrote only `src/components/core/ProductApp.tsx`, `src/app/globals.css`, `src/app/layout.tsx`, `src/app/icon.svg` and this file. No commit, no install, no artifact regeneration, no server restart. Checks ran on a copy at `/tmp/core-rebrand-build` (repo sources rsynced, `node_modules` symlinked) so the shared `.next/` and `out/` were not touched.

## Files (sha256 at hand-off)

| File | sha256 | Lines |
|---|---|---:|
| `src/components/core/ProductApp.tsx` | `b4137932f0a32816f0ed709e42d59ff96f899fa9f6a6fda892be340d5f78acc8` | 324 |
| `src/app/globals.css` | `19ca4e47ddf5d15878316bc7c42843f7f5ecc69ba56c52123684c86d9873405b` | 279 |
| `src/app/layout.tsx` | `74b1979d42f7772b006ac0c34c029da9f6a094efc35ead7a3026e7e6d9f0f7a1` | 23 |
| `src/app/icon.svg` | `8fd887e46e4a690390f77874f8daa099a344b10ecc80e71849771038956c2e3c` | 1 |

`icon.svg` is byte-identical to `swarm/brand/assets/somi/icons/favicon.svg` (same sha256).

## What changed

### Brand (source: `swarm/brand/guide/somi/README.md`, `lp-system/01-design-system-and-tokens.md` §1.1, §1.4, §2)
- Dark green gradient shell replaced by warm paper. `:root` tokens: page `#fffff5`, surface `#f8f8ea`, surface-2 `#f0f0e0`, surface-3 `#e7e7d5`, fg `#18201c`, fg-2 `#45463f`, fg-3 `#62635a`, line `#e3e3d2`, line-strong `#84857a`, ink `#1d2521`, hair `rgba(17,17,17,.14)`, ok/warn tints and texts from §1.4. Red `#ff3333` is used once, on the mark dots (`.brand-dots`).
- Header carries the Somi lockup inline (five dots + outlined "somi" letters, geometry copied from `swarm/brand/assets/somi/logo/somi-lockup.svg`), then "Fiscal" as text. The old "S" gradient tile is gone.
- One graphite primary action ("Abrir simulador") with the §1.4 CTA fill; the second hero action is a text link; the sign-off action is an outline button.
- Removed: radial/linear background gradients, blur, glow shadows, blob, uppercase eyebrows, pills, the four evidence stat cards, the hero stat card with mini metrics, the "✓" icon tile.
- Structure is hairlines: sections separated by a 1 px rule, a mono index (01–04), a medium-weight sentence-case heading, lead paragraph in the second column. Cards are flat, 1 px line, 12 px radius, no shadow.
- `font-variant-numeric: lining-nums tabular-nums` on `body`.
- Dead global classes from the pre-module shell were dropped (`.bars`, `.timeline`, `.duel-*`, `.proof-*`, `.badge*`, `.control-*`, `.scenario-*`, `.metric-mini`, `.evidence-*`, `.signoff-icon`, `.eyebrow`, `.mini-label`). A grep of `src/**/*.tsx` found no user outside `ProductApp.tsx`. Element defaults that modules inherit (`select`, `input`, `details`, `summary`, `table`, `th`, `td`, `pre.raw`) were kept and retinted; `th` is no longer uppercase.
- Host tokens for the modules, set on `:root`: `--line`, `--line-strong`, `--ok-text`, `--warn-text`, `--font-mono` (duel); `--somi-rule/-border/-muted/-surface/-focus/-danger/-font-mono/-tone-*` (scenario lab, evidence components); `--tm-*` incl. viz colours legacy `#84857a`, CBS `#1d2521`, IBS `#2f5a7d`, IS `#875814`; `--pd-*`. Old names (`--bg`, `--text`, `--muted`, `--dim`, `--accent`, `--accent-strong`, `--amber`, `--danger`, `--blue`) remain as aliases.

### Evidence copy (`ProductApp.tsx`)
- Scorecard: first figure column is now "Acerto ao centavo" (`centavo_accuracy`, bold). `exact_accuracy` moved to a second column labelled "Dentro de R$ 0,05", the label built from `accuracy_tolerance_brl` in the artifact. A note under the table says what each is and that `exact_accuracy` accepts up to R$ 0,05. Rendered values: 46,4% / 51,8% (no statute text), 75,4% / 88,2% (with statute text), n = 110 each.
- Scorecard rows are selected by `duelReplay.model_id` and `duelReplay.split` instead of the substring "deepseek".
- Run date: the note says it was not recorded upstream and gives the latest raw-file commit date from the artifact (27/11/2026). It disappears if a row ever carries `run_date`.
- "falhas/truncados 3/3" split into two labelled columns.
- The English `evalScorecard.warning` string is no longer printed; the pt-BR sentence states pilot, non-confirmatory, frozen test split not scored (artifact `caveats[0]`).
- Hero: the figure once captioned "débito bruto, sem créditos" is now a table with Débitos (CBS, IBS, IS, legacy, total = `highlighted_tax_brl`), Créditos (`recoverable_credit_brl`) and "Saldo: débitos menos créditos" (`net_cash_payable_brl`). For the 2027 furniture preset: 8.700,00 + 100,00 + 0,00 + 21.951,22 = 30.751,22; credit 0,00; balance 30.751,22.
- Coverage tags in the hero read the row's own `coverage` strings instead of hard-coded text.
- Receipt: one definition list (10.000 generated, 9.897 compared, 103 rejected, 0 discrepancies, tolerance R$ 0,00, negative control 11 of 986, DB V0073, repo @ commit, sha256).
- `not_covered` items are shown in Portuguese through a lookup; an unknown string falls back to the original with `lang="en"`.
- Removed wording: "IA versus motor — replay real", "evidência honesta de comportamento", "evidência antes da narrativa", "Essa separação é o produto", "human sign-off", "zero login · static-first". The duel lead now says the answers are recorded, read from the artifact, and no model is called when the page opens. `layout.tsx` description no longer says "comparação real entre IA e motor".
- No exclamation marks; headings and links in sentence case.

### Accessibility items from `swarm/wiki2/accessibility-audit.md`
- #2 scorecard wrapper has `role="region"`, `aria-label`, `tabIndex={0}`. #3 the `aria-label` on a roleless `div` is gone (the block is a captioned table). #4 `th scope` and `<caption>` added. #5 the status text can wrap. #6 decorative "S" and "✓" removed.
- Skip link, `main#conteudo tabIndex=-1`, section ids (`simulador`, `duelo`, `evidencia`, `cenarios`, `signoff`) and the single `h1` are unchanged.

## Measurements (copy build, headless Chrome at `/home/ubuntu/.local/bin/google-chrome`)

| Check | Result |
|---|---|
| `tsc --noEmit` | pass |
| `next build` | pass; `/` 70.3 kB, first load 173 kB |
| CSS bundle, gzip -9 | 12 532 B (all stylesheets, modules included) |
| Playwright, 45 tests | 40 pass, 3 skip (hidden NF-e), 2 fail — both in the duel module, see risks |
| Page horizontal scroll | none at 1280, 390, 320 px (`scrollWidth == clientWidth`) |
| Top bar height | 57 px at 1280 (sticky); 92 px at 390 and 123.5 px at 320 (not sticky below 720 px) |
| Link/button targets in shell | nav links 37–41 px high; the three actions 44 px |
| Skip link | first Tab stop, on screen at y 8–52 after its 120 ms transition, Enter moves focus to `#conteudo` |
| Text-spacing override at 320 px | page grows to 349 px; every overflowing node is inside the duel panel |
| Compliance gates on my four files | no error or warning |
| Token contrast (computed) | fg 16.54, fg-2 9.48, fg-3 6.05, ok-text 6.20, warn-text 6.07, err-text 8.24, info-text 7.25 on `#fffff5`; paper on ink 15.59; tag text on tints ≥ 5.4 |

The repo's own contrast test (`accessibility.spec.ts:568`, pixel-sampled) passed on the rebuilt page.

Not measured: Lighthouse, production latency, real devices, screen readers, dark mode (none is defined; `color-scheme: light`).

## Inferences
- First-load JS is 173 kB against 150 kB in the baseline regrade. I did not build the previous shell for comparison; the duel and scenario modules changed heavily in other lanes, and my change to `ProductApp.tsx` is small, so I attribute most of it to them. Unverified.
- Viz colours for IBS (`#2f5a7d`) and the info/error text colours are my choices; the guide gives no blue or red-text token. They are tinted to sit on paper and clear 4.5:1.

## Dead ends
- Satoshi was not shipped. The guide says its licence is unchecked (`guide/README.md` l.12, `lp-system/09` l.111), no licence file came with `somi-lp/src/fonts/Satoshi-Variable.ttf`, and `src/fonts/` is outside this lane. The stack names Satoshi first, so it is used when installed; headless Chrome here rendered the system sans. `next/font/google` was not used either: `static_fallback_check.py` warns on it and it needs network at build.
- My first contrast probe reported 1.00:1 for the primary button because it read `background-color` and the fill is a `background-image`. Discarded; the pair is 15.59:1.
- A paper-coloured inset focus ring on the skip link failed the repo's 1.4.11 ring test (1:1 against the page). Replaced with an ink ring, offset 2 px; the test passes.

## Integration risks
1. **Two e2e failures, not in this lane:** `accessibility.spec.ts:709` at 320 px and at 640x400 report a scrollable `div` with no keyboard access containing "Contagem por braço" (`src/modules/duel/copy.ts:32`). The duel lane needs `tabIndex={0}` plus a role and name on that wrapper.
2. **Compliance errors, not in this lane:** `private.mark.avenza` at `src/modules/duel/duel.module.css:2` (the word in a comment) and `artifact.unlisted` for `public/data/prompt-materials.json`. I hit the same mark gate in `globals.css` and removed the word.
3. **`PROVENANCE.md` l.15 says no Avenza marks.** The shell now shows the Somi mark and wordmark and the favicon is the Somi icon. The gate only matches the word, so it passes, but whether the Somi mark may ship in a public repo is the owner's call; no licence file accompanies the assets. `PROVENANCE.md` likely needs a line about it.
4. **Unit tests:** 5 failures in `tests/unit/artifactSchemas.test.ts` (scorecard and duel key sets), caused by the regenerated artifacts, not by the shell.
5. **Video pipeline strings** (`docs/video/final-assets/pipeline/script.json`, case-sensitive `includes`): "abrir simulador" is now "Abrir simulador" (beat b02). "Proof-DAG citável", "Scorecard real de pilotos" and "Limite de cobertura" were kept as `h3` text on purpose. Beat b21's sentence "a coluna de acerto tolera até cinco centavos" no longer matches the first column, which is centavo-exact.
6. **Nav label** is "Duelo" (was "IA × motor"); the e2e regex `/duelo|duel|IA\s*[×x]/` still matches.
7. **Module tokens:** if a module lane defines `--tm-*`, `--pd-*` or `--somi-*` on its own root, that value wins over the shell. Module CSS still has a few dark-shell literals (for example `TimeMachine.module.css:826`, an amber rgba note) that now sit on paper; they are legible but belong to the module lanes.
8. `EvalScorecard` in `src/lib/types.ts` lacks the schema 1.1.0 fields; `ProductApp.tsx` reads them through a local `ScoreRow` type. Adding them to `types.ts` would remove the cast.
9. Screenshots and probe scripts are in `/tmp/core-rebrand-shots/` (not in the repo). A static server on port 47631 serving the copy build was started under `timeout 900` and ends on its own.
