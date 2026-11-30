# avenza-brand-analysis — lane report

Date 2026-11-30, about 14:25 UTC. Research lane. Output: `docs/BRAND.md` (300 lines). No product code edited, no install, commit, branch switch, restart or delete. Scratch files are in `/tmp/satoshi-check/` and `/tmp/out.txt`, outside the repo.

## Files written

- `docs/BRAND.md` (new)
- `swarm/wiki2/avenza-brand-analysis.md` (this file)

## Sources read

- `swarm/brand/guide/` : `README.md`, `avenza/README.md`, `somi/README.md`, `lp-system/README.md` and `01`, `09` in full; `02`, `04`, `05`, `08` in large part; `03`, `06`, `07` in the sections cited. Not every line of `02` to `07` was read.
- `swarm/brand/somi-lp/src/` : `app/layout.tsx`, `app/page.tsx`, `app/globals.css` (lines 1-80), `brand/tokens.css`, `components/somi/somi-base.css` (1-150), `motion.ts`, `somi-logo.tsx`, `avenza-wordmark.ts`, `platform-stage.css` (1-60), `content/site.ts`, `package.json`. The large section components (`pulso-hero.tsx`, `cursor-swarm.tsx`, `fiscal-avalanche.tsx`, `platform-stage.tsx`, `pulso-footer.tsx`, `cursor-crew.tsx`) were judged from the guide's description of them (`lp-system/07`, `08`, `09`), not line by line.
- `swarm/brand/assets/somi/` : `tokens/tokens.css`, `tokens/tokens.json`, `logo/somi-mark.svg`, head of `logo/somi-lockup.svg`, head of `react/logo.tsx`.
- Product at `9de366f`: `src/app/globals.css` (1-90), `src/app/layout.tsx`, grep of `src/components/core/ProductApp.tsx`, `src/modules/design/README.md`, `src/modules/design/tokens.css` (1-80).

## Verified facts

1. Brand colours agree across three sources: paper `#fffff5`, ink `#111111`, red `#ff3333`, rule `#e0e0d8`, muted `#666660` (`assets/somi/tokens/tokens.css`, `somi-lp/src/brand/tokens.css`, `guide/lp-system/01-…md:13-19`).
2. The retinted Lime cockpit palette in the brief matches `guide/lp-system/01-…md:47-58` and `somi-lp/src/components/somi/platform-stage.css:10-24` value for value.
3. Red is mark-only in product UI: `guide/somi/README.md:29`, `guide/lp-system/01-…md:19`. The red cursors and orange `#ff6c0a` are marketing-only: `guide/lp-system/09-…md:30-33`, `guide/somi/README.md:31`.
4. `assets/somi/icons/favicon.svg` and `assets/somi/logo/somi-mark.svg` are byte-identical (sha256 `8fd887e46e4a690390f77874f8daa099a344b10ecc80e71849771038956c2e3c`).
5. The pack holds nine logo SVGs, all "somi" alone. There is no "Somi Fiscal" lockup.
6. `somi-lp/src/fonts/Satoshi-Variable.ttf` is 127,420 bytes, sha256 `02ad131926aa46d282b6af73ad2bcaecb0ec6ef3b830a2f08dcabef44f1140ff`. It is byte-identical to `Fonts/TTF/Satoshi-Variable.ttf` inside the zip served today by `https://api.fontshare.com/v2/fonts/download/satoshi` (zip sha256 `4b561346b5c6b35f5cb59763875464d33e8ede384e5539e35769752ccd748134`, 2,168,134 bytes).
7. That zip contains `License/FFL.txt`, headed "ITF Free Font License (FFL) Version 2.0 - 17 Aug 2026", 12,734 bytes, sha256 `145e7fe2429a3336ba215c070ef722000e01348a3e1baaa127e871bb5012f554`. The Fontshare API font list gives Satoshi `license_type: "itf_ffl"`.
8. FFL §01 permits commercial use, self-hosting on the licensee's own site by `@font-face`, and logos. §02 forbids making the font available to others "through another font website, font library, marketplace, repository, download service…" and forbids subsetting, format conversion and metadata changes.
9. The official zip also holds `Fonts/WEB/fonts/Satoshi-Variable.woff2`, 42,588 bytes, sha256 `e739aff9b4d02c264341d6d4872edcda28e79373aeda936f659566a1cd3eb47f`.
10. `https://github.com/caiotheodoro/somi-fiscal` returned HTTP 200 without credentials; `https://github.com/avenza-cloud/somi-lp` returned 404. The GitHub API call was rate-limited, so visibility rests on those two status codes.
11. No licence file exists anywhere under `swarm/brand/` (`find -iname '*licen*'` returned nothing). The font's name table carries "Copyright 2017-2021 Indian Type Foundry" and `https://fontshare.com/terms`.
12. `swarm/brand/` is untracked and not matched by `.gitignore` (`git check-ignore` printed nothing; `git status` shows `?? swarm/brand/`). Other `swarm/` paths are tracked.
13. Instrument Sans and JetBrains Mono are SIL OFL 1.1 (`google/fonts` `ofl/instrumentsans/OFL.txt`, `ofl/jetbrainsmono/OFL.txt`, first lines read).
14. `https://api.fontshare.com/v2/css?f[]=satoshi@400,500,700&display=swap` returned HTTP 200, `text/css`, 1,759 bytes.
15. Current product is the opposite of the brand on the root page: dark ground `#07100f`, three background gradients (`src/app/globals.css:26-28`), accent `#5ee5a7`, `--radius: 22px` (17), blur (45), glow (51), blurred blob (80), uppercase eyebrows (60, 81), `h1` to 86 px (61), an "S" gradient tile as logo (`ProductApp.tsx:167`), six eyebrow strings, three of them English (`ProductApp.tsx:19, 48, 67, 133, 149, 171`).
16. `src/modules/design/contrast.test.ts:78` forbids `https?:`, `url(` and `@font-face` in the design stylesheets.

## Measurements

Contrast computed with the WCAG relative-luminance formula from hex values (Python, this lane). Not pixel-sampled.

| Foreground | page `#fffff5` | surface `#f8f8ea` | surface-2 `#f0f0e0` | surface-3 `#e7e7d5` |
|---|---:|---:|---:|---:|
| ink `#111111` | 18.77 | 17.63 | 16.41 | 15.10 |
| fg `#18201c` | 16.54 | 15.53 | 14.46 | 13.30 |
| fg-2 `#45463f` | 9.48 | 8.91 | 8.29 | 7.63 |
| fg-3 `#62635a` | 6.05 | 5.68 | 5.29 | 4.86 |
| muted `#666660` | 5.74 | 5.39 | 5.02 | 4.62 |
| ok-text `#246e3a` | 6.20 | 5.82 | 5.42 | 4.99 |
| warn-text `#875814` | 6.07 | 5.71 | 5.31 | 4.89 |
| line-strong `#84857a` | 3.72 | 3.49 | 3.25 | 2.99 |
| red `#ff3333` | 3.62 | 3.40 | 3.16 | 2.91 |
| line `#e3e3d2` | 1.29 | 1.21 | 1.13 | 1.04 |

Paper on CTA `#1d2521`: 15.59. ok-text on ok-tint: 5.52. warn-text on warn-tint: 5.46. The fg, fg-2, fg-3, line-strong, line and red rows equal the figures the accessibility lane reported independently in `swarm/wiki2/accessibility-audit.md`.

## Inferences (not verified)

- Committing a Satoshi file to this public repository would breach FFL §02. This is a plain reading of the text by a non-lawyer.
- Fetching the official woff2 at deploy time into an ignored directory and serving it unmodified fits §01. Not confirmed with the licensor. Whether `next/font/local` rewrites the file was not tested.
- Satoshi wins over Instrument Sans for product UI because `guide/somi/README.md:30` is the product pack and `guide/lp-system/01-…md:78` describes a demo embedded in a landing page. The guide does not resolve this itself.
- The tone treatments for `info`, `speculative`, `critical` and `neutral`, the chart pattern approach, the app type scale, the "Somi lockup + hairline + Fiscal as text" header, and the copy directions are this lane's proposals. The guide supplies only ok and warn pairs and says charts are ink.
- A 42.6 kB font would add to the reported 150 kB first load. The effect on real load time was not measured.

## Dead ends

- `https://www.fontshare.com/licenses/itf-ffl` and `/terms` are JavaScript shells; no licence text without a browser. The licence came from the download zip instead.
- `api.fontshare.com/v2/licenses`, `/licenses/itf_ffl`, `/fonts/satoshi`: 404 or 400.
- GitHub REST API for repository visibility: rate-limited for this IP.
- `fontTools` is absent from the contabench venv; name-table data was read with `strings`. `fsType` embedding bits were not read.
- `guide/somi/README.md` lists `guidelines/`, `states/`, `menubar/`, `avatars/`, `motion/`, `sound/`, `contact-sheet.png`. None were copied to the VM, so the rendered guideline page was not seen.

## Integration risks for the orchestrator

1. **Do not `git add` `swarm/brand/`.** It contains private `somi-lp` source, the Satoshi TTF and three `.tgz` archives, and it is not ignored. Add `swarm/brand/` to `.gitignore` or stage paths explicitly. This lane could not edit `.gitignore`.
2. **No Satoshi binary in git**, in `public/` or elsewhere. Default to the name-only stack `"Satoshi", ui-sans-serif, system-ui, sans-serif`. Self-hosting at deploy is the owner's call.
3. **Logo files in a public Apache-2.0 repo.** The guide says the Avenza name and dot mark are not trademark-cleared (`guide/avenza/README.md:103`). If the core-rebrand lane copies the SVGs or `logo.tsx` into `src/` or `public/`, the owner should confirm, and the licence notice should exclude the marks.
4. **Contrast tests will need new pairs.** `src/modules/design/contrast.ts` lists pairs for the current tokens. `line-strong` on `surface-3` is 2.99:1 and must not be used as a control boundary there.
5. **Accessibility results do not carry over.** `validation/accessibility-final.md` was measured on the dark theme. Re-run `tests/e2e/accessibility.spec.ts` after the rebrand; the focus ring must become ink.
6. **Module-local variables.** `duel.module.css` (`--duel-*`), `ScenarioLab.module.css` (`--lab-*`), `TimeMachine.module.css` and `ProofDagExplorer.module.css` (`--_mono` and others) each define their own colours. A change to `globals.css` alone will leave them off-brand. `src/modules/design/bridge.css` is the existing seam.
7. **Agent-state engine.** `assets/somi/react/engine.ts` and `dot-mark.tsx` animate thinking and working states. Mounting them would suggest live model activity; `docs/BRAND.md` §1 says not to.
8. **Brief versus older notes.** `swarm/wiki2/orchestrator-state.md` still lists rules from the older VM source (one orange action, blue sign-off, Instrument Sans with Atkinson mono, 28/36/44 controls). The correct guide has none of these: the single action is graphite `#1d2521`, orange is marketing-only, and no control-height scale is given.
9. **Dark theme** is not specified by the guide. Light should be the default; any dark theme is outside the brand.

## docs/BRAND.md contents

§1 identity and asset table with hashes; §2 tokens, contrast, one primary action, evidence tones, charts, removals; §3 faces, Satoshi licence and four shipping options, type rules; §4 layout; §5 voice with six string corrections; §6 motion; §7 accessibility; §8 somi-lp reuse and reject table (20 rows); §9 asset cautions; §10 checklist. Every rule is tagged guide, derived or open.
