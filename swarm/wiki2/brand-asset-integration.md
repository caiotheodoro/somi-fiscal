# brand-asset-integration

Lane: implementation. Writable ownership: `public/brand/**` plus this report.
Nothing outside those paths was created or modified. No commit, no branch
switch, no npm install, no deletion.

## What was done

Created `public/brand/` (did not exist) with 17 files, 33,931 bytes total.
Source `swarm/brand/assets/somi/` is 34 files, 298,864 bytes.

| File | Bytes | Origin | SHA-256 |
|---|---|---|---|
| `logo/somi-lockup.svg` | 2905 | byte copy of `logo/somi-lockup.svg` | `f6f915c7…673b9d` |
| `logo/somi-lockup-inverse.svg` | 2905 | byte copy | `f4853f8c…423316` |
| `logo/somi-lockup-mono.svg` | 2915 | byte copy | `916a0b7d…47dd93` |
| `logo/somi-mark.svg` | 466 | byte copy | `8fd887e4…6c2e3c` |
| `logo/somi-mark-ink.svg` | 466 | byte copy | `0f849364…617092` |
| `logo/somi-mark-mono.svg` | 471 | byte copy | `393bca8b…713288` |
| `logo/somi-icon-tile.svg` | 528 | byte copy | `0af1219b…9fcd7a` |
| `icons/favicon.svg` | 466 | byte copy of `icons/favicon.svg` (same bytes as `logo/somi-mark.svg`) | `8fd887e4…6c2e3c` |
| `icons/favicon-16x16.png` | 411 | byte copy, 16×16 RGBA | `c1bc9568…d37238` |
| `icons/favicon-32x32.png` | 709 | byte copy, 32×32 RGBA | `bb60df8c…b93c71` |
| `icons/apple-touch-icon.png` | 2760 | byte copy, 180×180 RGB | `29446c84…d70a2e` |
| `icons/icon-192.png` | 3283 | byte copy, 192×192 RGB | `3bca2ffa…7f7012` |
| `icons/icon-512.png` | 9391 | byte copy, 512×512 RGB | `a79eccb2…bbddfb` |
| `tokens/somi-tokens.css` | 533 | derived, not a byte copy | `89a8a7a8…3f5002` |
| `tokens/somi-tokens.json` | 878 | derived, not a byte copy | `287b1ae3…0b3833` |
| `README.md` | 3434 | written here (provenance, use, caveats) | see `SHA256SUMS` |
| `SHA256SUMS` | 1410 | full hashes of the 16 files above | n/a |

Full hashes: `public/brand/SHA256SUMS`.

## Verified facts

- All 13 files under `public/brand/logo` and `public/brand/icons` are
  byte-identical to their sources (`cmp` against `swarm/brand/assets/somi/…`, 13/13 same).
- `sha256sum -c SHA256SUMS` in `public/brand` reports OK for all 16 entries.
- All 8 SVGs parse as XML (`xml.dom.minidom`). None contains `<text>`,
  `font-family` or `@font-face` (grep count 0 per file), so the lockups do not
  need Satoshi installed.
- `icons/favicon.svg` and `logo/somi-mark.svg` have the same SHA-256.
- Derived token files keep source values unchanged. CSS: the seven `--somi-*`
  declarations; the seven parent alias variables are omitted. JSON:
  `brand.product`, `colour`, `type`, `mark`; `brand.parent`, `brand.descriptor`,
  `statesEngine`, `motion` omitted.
- No font file was copied. The only font file in the copied brand material is
  `swarm/brand/somi-lp/src/fonts/Satoshi-Variable.ttf`; no licence file sits
  next to it or anywhere under `swarm/brand` (`find -iname 'LICENSE*' -o -iname 'OFL*'`: none).
- `public/brand/**` contains no occurrence of the string "avenza"
  (`grep -rIil`: no hits); `check_private_marks.py --json` returns zero
  findings under `public/brand`.
- `public/brand` is not git-ignored and is currently untracked (`?? public/brand/`).
- Nothing in the app references `public/brand` yet. `src/app/icon.svg` is still
  the old green `#5ee5a7` tile with a system-font "S"; it belongs to another lane.

## Licence and trademark caveats (verbatim from the guide)

- `swarm/brand/guide/README.md:12`: "Check the Satoshi licence before this repo leaves the company."
- `swarm/brand/guide/avenza/README.md:102`: "**Fonts.** `guidelines/kit/` holds Satoshi and Inter so the pages render. Check the Satoshi licence before passing those files outside the company."
- `swarm/brand/guide/avenza/README.md:103`: "**Trademark.** Another software company uses the name Avenza, and three by three dot grids are common marks. Neither the name nor the mark has been cleared."
- `swarm/brand/guide/lp-system/09-somi-page-decisions-and-delivery.md:111`: "Satoshi's licence is unchecked and the font file is in the repo."
- `swarm/brand/guide/somi/README.md:7`: the wordmark is "**Satoshi Medium** (`500`, `-0.04em`, lowercase `somi`), outlined to vectors in the logo files."

Unknown, and left unknown:

- Whether the Satoshi licence permits redistributing glyph outlines in a logo
  or self-hosting the font. Not verified.
- Whether the Somi name or five-dot mark has trademark clearance. The guide
  only speaks of the parent name and mark, and says not cleared.
- Under what licence the owner publishes the logo files. No licence file came
  with the pack. `package.json` says Apache-2.0 for the repo; nothing states
  that this is meant to cover the marks.

## Integration risks (orchestrator action)

1. **Policy conflict with the rebrand.** `PROVENANCE.md:15` says "No client
   invoices, private tax data, Avenza marks, or private runtime dependencies",
   and `scripts/compliance/config.json` has a `private_marks` entry
   `\bavenza\b` at severity error. Measured after this lane's work:
   `python3 scripts/compliance/run_all.py` exits 1 with errors=204. The
   private-marks gate alone reported 203 errors: 201 under `swarm/`, 1 in
   `src/modules/duel/duel.module.css:2`, 1 in `tsconfig.tsbuildinfo`. None come
   from `public/brand`. This is why the token files here are derived instead of
   byte copies (the source tokens carry `--avenza-*` aliases and
   `"parent": "Avenza"`). Whether the five-dot Somi mark itself counts as a
   mark the policy excludes is the owner's call; I did not decide it.
2. **One new compliance warning from this lane.** `run_all.py` provenance gate:
   `WARNING artifact.outside-data-dir public/brand/tokens/somi-tokens.json`
   ("JSON under public/ outside public/data is not covered by the manifest").
   I did not remove the file because the lane rules forbid deletion. The CSS
   file carries everything the UI needs. To clear the warning, delete
   `public/brand/tokens/somi-tokens.json`, drop its line from `SHA256SUMS`, and
   drop its row in `public/brand/README.md`, then regenerate the `README.md`
   hash line.
3. **`README.md` and `SHA256SUMS` are served publicly** at `/brand/README.md`
   and `/brand/SHA256SUMS` under `output: "export"`. They contain no absolute
   paths or secrets, but they do name `swarm/brand/...` repo paths.
4. **`basePath`.** `next.config` reads `BASE_PATH`; any `<link rel="icon">` or
   `<img src>` to `/brand/...` must be prefixed with it.
5. **Token mismatch.** `--somi-rule` is `#e0e0d8` and `--somi-muted` is
   `#666660` in the pack tokens. The cockpit palette in the swarm brief uses
   line `#e3e3d2` and fg-3 `#62635a` (from `guide/lp-system/01`). These are
   different values; core-rebrand must choose per surface. I did not measure
   contrast for either.
6. **Wiring is not done.** Core-rebrand owns `src/app/layout.tsx` and
   `src/app/icon.svg`. Suggested: replace `src/app/icon.svg` content with
   `public/brand/icons/favicon.svg` bytes, or point `metadata.icons` at
   `/brand/icons/favicon.svg`, `favicon-32x32.png`, `apple-touch-icon.png`;
   header lockup from `/brand/logo/somi-lockup.svg` (height set, width auto,
   `alt="Somi"`).
7. **`somi-lockup-mono.svg` / `somi-mark-mono.svg` use `currentColor`**, which
   only resolves when the SVG is inlined; through `<img>` they render black.

## Dead ends

- `https://www.fontshare.com/licenses/itf-ffl` returned only "Enable
  javascript to use this application." through the fetch tool. The Satoshi
  licence text was not read.
- `xmllint` is not installed; used Python `xml.dom.minidom` instead.

## Measurements

- Copied set: 17 files, 33,931 bytes (16,554 bytes PNG, 11,122 bytes SVG incl. the favicon copy, 1,411 bytes tokens, 4,844 bytes README + SHA256SUMS).
- Skipped from source: 7 PNG lockups/mark (219,477 bytes), `icon-512-dark.png` (10,434), 4 state favicon PNGs and 1 state SVG, `somi-icon.svg`, `somi-icon-tile-dark.svg`, 4 `react/` files, and the 2 original token files (replaced by derived ones).
- No rendering, contrast, Lighthouse or build measurement was run in this lane.

## Commands run

- `cp -p` of 13 files from `swarm/brand/assets/somi/{logo,icons}` to `public/brand/{logo,icons}`
- contabench venv python to derive `somi-tokens.json` and parse SVGs
- `sha256sum`, `cmp`, `grep`, `file`, `find`
- `python3 scripts/compliance/check_private_marks.py [--json]`, `python3 scripts/compliance/run_all.py` (read-only gates)
