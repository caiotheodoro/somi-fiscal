# xlsx-decision (lane report)

Full decision record: `validation/xlsx-decision.md`.

## Outcome

Implemented a zero-dependency deterministic `.xlsx` writer. Not wired into the UI; not opened in a real spreadsheet application. Recommendation: integrate behind one manual open check, otherwise cut and keep CSV.

## Files written (all inside lane ownership)

- `src/modules/time-machine/xlsx.ts` — 452 lines, sha256 `797eb633eca81086d3d0c612a74903ac1e5ab9623ed378605362b90d9a943f7b`
- `tests/unit/xlsx.test.ts` — 345 lines, 13 tests, sha256 `bfd1faf61df463a3f395b94dfff9d6a04e5024997abaaa7834bcd1708c31a55c`
- `validation/xlsx-decision.md`
- `swarm/wiki2/xlsx-decision.md`

Scratch outside the repo: `/tmp/xlsxcheck/` (dump script, six generated workbooks, a venv with openpyxl 3.1.5).

## Verified facts

- `npx vitest run tests/unit/xlsx.test.ts`: 13 passed.
- `npx tsc --noEmit`: 0 diagnostics in `xlsx.ts` or `xlsx.test.ts`.
- Output is byte-identical across builds and across processes; per-preset sizes 24 420–25 804 bytes, 0.20–0.30 ms per build on this VM.
- `unzip -tq`, Python `zipfile.testzip()` and `xml.dom.minidom` accept every part of all generated files.
- openpyxl 3.1.5 loads all 5 preset workbooks with no warnings; 405 engine amount cells equal `presets.json` at centavo scale; no formula cells.
- Cell-for-cell parity with `buildPresetCsv(..., { dialect: "machine" })` for all presets; headers equal `CSV_HEADERS`.
- `npm view`: `xlsx` 0.18.5 (Apache-2.0, 7.5 MB, 7 deps), `exceljs` 4.4.0 (MIT, 21.8 MB, 9 deps), `write-excel-file` 4.1.1 (MIT, 1.8 MB, dep `fflate`), `fflate` 0.8.3 (MIT).
- GitHub advisories GHSA-4r6h-8v6p-xvw6 and GHSA-5pgg-2g8v-p4x9 list no patched `xlsx` version on npm.
- `package.json` and `package-lock.json` were not touched by this lane (they show as modified in `git status` from another lane).

## Inferences

- Excel and LibreOffice should open the file, since the part layout is the usual minimal one and a third-party reader accepts it. Not tested.
- The client bundle cost is small (19.8 kB source, 6.9 kB gzip unminified). Minified delta not measured.

## Dead ends

- No LibreOffice, Excel or openpyxl on the VM or in the contabench venv; real-application open check was not possible. openpyxl was installed only in `/tmp`.
- No `esbuild`/`tsx` binary in `node_modules/.bin`; bundle size not measured. Node's `--experimental-strip-types` was used to run the dump script.
- Reusing the CSV column list was not possible without editing `csv.ts` (not exported, other lane). Duplicated with a parity test.

## Integration risks

- The repo-wide `npx tsc --noEmit` reported 25 errors at the time, none from this lane: `src/modules/duel/*` (`within_tolerance` missing), `src/modules/nfe/*` (`ns` missing), and `swarm/brand/somi-lp/src/**` being picked up by `tsconfig.json`'s `**/*.ts` include. The last one will break `npm run typecheck` until `swarm` is excluded or the copy is moved.
- The repo-wide `npx vitest run` showed 5 failing tests in 8 files (NF-e and others mid-edit by other lanes); `tests/unit/xlsx.test.ts` passes in isolation.
- The xlsx test reads `public/data/presets.json` live; it does not pin data hashes, so regenerating artifacts does not break it. The per-preset hashes in the decision record will go stale on regeneration.
- `TimeMachine.tsx:270` status text hard-codes `csvFilename`; a second export button needs that line changed.
- Do not claim xlsx in README, submission or video until a human opens a file in Excel/LibreOffice.
