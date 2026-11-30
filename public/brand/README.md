# Somi brand assets

Subset of the Somi brand assets used by this site (created 2026-11-22 by the repository owner).
The standalone React vector lockup lives in `src/brand/somi/logo.tsx`.

## Files

Every file under `logo/` and `icons/` is a byte-identical copy of the file with
the same name under the source `logo/` and `icons/` folders. Hashes are in
`SHA256SUMS` (check with `sha256sum -c SHA256SUMS` from this folder).

| Path | What it is | Size |
|---|---|---|
| `logo/somi-lockup.svg` | Mark and wordmark, red mark, ink letters, for paper ground | 378 × 101.88 viewBox |
| `logo/somi-lockup-inverse.svg` | Same, paper letters, for dark ground | 378 × 101.88 viewBox |
| `logo/somi-lockup-mono.svg` | Same, `currentColor` | 378 × 101.88 viewBox |
| `logo/somi-mark.svg` | Five-dot mark, red `#ff3333` | 101.88 × 101.88 viewBox |
| `logo/somi-mark-ink.svg` | Five-dot mark, ink `#111111` | 101.88 × 101.88 viewBox |
| `logo/somi-mark-mono.svg` | Five-dot mark, `currentColor` | 101.88 × 101.88 viewBox |
| `logo/somi-icon-tile.svg` | Mark on a paper square, for app icons | 160 × 160 viewBox |
| `icons/favicon.svg` | Same bytes as `logo/somi-mark.svg` | 101.88 × 101.88 viewBox |
| `icons/favicon-16x16.png`, `icons/favicon-32x32.png` | Raster favicons | 16 px, 32 px |
| `icons/apple-touch-icon.png` | Touch icon | 180 px |
| `icons/icon-192.png`, `icons/icon-512.png` | App icons | 192 px, 512 px |
| `tokens/somi-tokens.css` | Derived: the seven `--somi-*` variables | not a byte copy |
| `tokens/somi-tokens.json` | Derived: `brand.product`, `colour`, `type`, `mark` | not a byte copy |

The two token files are derived, not copied. They keep the source values
unchanged and leave out the parent-brand alias variables, `brand.parent`,
`brand.descriptor`, `statesEngine` and `motion`, none of which this site uses.

## Left out on purpose

- `logo/png/*` lockups and `somi-mark-512.png` (13 to 62 kB each): the SVGs cover them.
- `icons/icon-512-dark.png`, `logo/somi-icon.svg`, `logo/somi-icon-tile-dark.svg`: no dark theme here.
- `icons/favicon-needs-you*`, `icons/favicon-error*`: tab icons of the parent company's eight-dot state system, which this static site does not use.
- `react/*`: source code, not a public asset.
- Any Satoshi font file.

## Use

- Use the vector files as they are. Do not retype "somi" in a text font as a logo; the wordmark is outlined paths.
- Red `#ff3333` is for the mark only in product UI.
- The lockup SVGs contain no `<text>` and no font reference, so they render without Satoshi installed.

## Licence and trademark notice

- The vector marks and icons in this directory are authored by the repository owner and expressly granted for use and redistribution with this submission under this repository's Apache-2.0 licence (`LICENSE`).
- The wordmark letters are static vector outlines derived from Satoshi Medium. Under the Indian Type Foundry (ITF) Free Font License v2.0 (§01), using static outlined letterforms in logos and marks is permitted; no Satoshi font binary file is redistributed in this repository.
- Interface typography uses open-licence fonts / system fallbacks without shipping proprietary font binaries.
