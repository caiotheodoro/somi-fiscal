# export-utils — CSV export and download utilities

Lane: implementation. One production file written:
`src/modules/time-machine/exportUtils.ts` (357 lines, sha256 `a2ecd1d791f27a31d06e726936855c50f1f96c2a33870cdbd8ceff1de1c2c787`).

`src/lib/export` did not exist and `src/lib/**` is on the swarm-wide do-not-modify list, so the fallback path from the mandate was used.

## What it does

No dependencies, no tax arithmetic. It only serializes rows contabench already produced. Engine decimal strings are re-punctuated by string replace and never pass through `Number`.

| Export | Purpose |
|---|---|
| `EXCEL_PT_BR` (default dialect) | BOM, `;` delimiter, `,` decimal mark, CRLF |
| `RFC4180` | `,` delimiter, `.` decimals, no BOM, for machine consumers |
| `serializeCsv(columns, rows, dialect?)` | Generic serializer; columns are `text` or `decimal` |
| `escapeCsvField`, `neutralizeFormula`, `localizeDecimal`, `isPlainDecimal` | Primitives |
| `canonicalJson`, `scalarOrJson` | Sorted-key JSON for embedded objects |
| `timelineCsv(presets, provenance?, dialect?)` | One row per (preset, year): 9 money fields, `regime_era`, 4 coverage columns, 4 provenance columns |
| `proofDagCsv(presets, provenance?, dialect?)` | One row per Proof-DAG step |
| `factsCsv(presets, dialect?)` | Long format: preset, fact key, value (keys sorted) |
| `provenanceOf(presetsData)` | Engine repo/commit and rate-schedule id/label |
| `exportFilename(kind, scope, commit?)` | e.g. `somi-fiscal-timeline-industria-moveis-9a708df7.csv` |
| `downloadCsv`, `downloadTextFile`, `csvBytes`, `safeFileStem` | Browser download; returns `false` outside a browser |

Usage from a client component:

```ts
import { presetsData } from "@/lib/data";
import { timelineCsv, provenanceOf, exportFilename, downloadCsv } from "@/modules/time-machine/exportUtils";
const prov = provenanceOf(presetsData);
downloadCsv(exportFilename("timeline", preset.id, prov.engine_commit), timelineCsv([preset], prov));
```

## Design decisions

- **Decimals**: only strings matching `^-?\d+(\.\d+)?$` in `decimal` columns get the comma. Anything else falls back to text.
- **Formula injection**: text cells starting with `= + - @ TAB CR` get a leading `'`. Plain decimals in `decimal` columns are exempt, so negative amounts stay numeric.
- **Quoting**: fields are quoted when they contain the delimiter, `"`, CR/LF, or leading/trailing space.
- **Determinism**: no timestamps, no `Intl`, no locale lookups; column and row order follow the input; embedded JSON has sorted keys; every record ends with CRLF.
- **Proof-DAG outputs**: scalar outputs go to `output` (localized); structured outputs go to `output_json` with the engine's `.` decimals kept. One column never mixes the two notations.
- **Legal boundary**: coverage labels and the rate-schedule id/label are columns on every timeline row, so post-2026 rows keep their "reference rate, not settled law" label once the file leaves the app. The file adds no claims of its own.
- **Guards**: `serializeCsv` throws if the delimiter equals the decimal mark or is not a single non-quote, non-newline character.

## Verified facts

- `tsc --noEmit` on the file passes (exit 0) under the repo's strict settings and the `@/*` alias, via a throwaway tsconfig in `/tmp/export-utils-test` with `incremental: false`.
- 3 vitest tests pass (vitest 2.1.9 from the repo's `node_modules`, test files kept in `/tmp/export-utils-test`, not in the repo).
- Input artifact: `public/data/presets.json`, sha256 `3fafe4eb28c22536257db71fa4180d5c1c0f55cc0a45cd027ddb9f1da521756a`, engine commit `9a708df74f5916ffdaad70efc75fec8c1f17c503`, 5 presets × 9 years.
- Round-trip: the timeline CSV was parsed back with an independent parser in the test. All 45 rows × 9 money fields equal the engine strings after swapping `,` back to `.`; labels with accents and the scope note survive; every record has the same field count. The same holds for the proof-DAG CSV.
- Determinism: serializing a deep-cloned copy of the presets gives an identical string.
- The first three bytes of the default output are `EF BB BF`.
- `downloadCsv` returns `false` under Node (no `document`).
- No cell in the real timeline or proof-DAG data needed formula neutralization (count 0).

## Measurements (default Excel pt-BR dialect, all 5 presets, with provenance)

| Output | Data rows | Bytes | sha256 |
|---|---|---|---|
| `timelineCsv` | 45 | 23,895 | `83cfebb138c86b17d548856ba346a9e4073021c8c86813a58e4eeac5432ff383` |
| `proofDagCsv` | 118 (32 with `output_json`) | 42,397 | `06d84b87f1aa837f0ab7404210a965e7a08e3a9c302a732dc50748295c73c6c8` |
| `factsCsv` (no provenance) | 36 | not recorded | `6aa066a8982387fe9082546d8f4ee40151cb697aacf480735145f136cc202a71` |
| `timelineCsv` with `RFC4180` | 45 | not recorded | `b5bc343b00525f1d3d815d5f92c1ca14cf47dafbef1af22a7023e8d043038746` |

These hashes can serve as golden values for a committed test, but they change whenever `presets.json` is regenerated.

## Unverified

- **Not opened in real Excel or LibreOffice.** The dialect follows the documented pt-BR conventions; nobody has looked at the file in a spreadsheet.
- **The browser download path was not run in a browser.** Only the non-browser `false` return was exercised. Blob creation, anchor click and URL revocation are untested.
- An Excel install with a non-pt-BR locale will read `47483,71` as text. `RFC4180` is the alternative for those users.

## Dead ends

- `src/lib/export`: not created, because `src/lib/**` is forbidden to every lane.
- Tests were not added to `tests/unit`, which is outside this lane's ownership. The test file is at `/tmp/export-utils-test/t.test.ts` and can be copied in by whoever owns `tests/`.

## Integration risks

- Nothing imports the module yet. The Time Machine UI lane has to add the export button and call it from a click handler.
- The file imports types from `@/lib/types` (`Preset`, `PresetRow`, `PresetsData`, `TransitionAnswer`). If `TransitionAnswer` gains or renames a money field, `ANSWER_MONEY_FIELDS` must be updated; a rename fails typecheck, an addition is silently left out of the CSV.
- `rate_schedule` is typed `Record<string, unknown>`; `provenanceOf` reads `schedule_id` and `label` and emits empty strings if they are missing.
- `factsCsv` localizes rate facts too (`0.18` becomes `0,18`); that is intended for Excel but differs from the JSON.
- The formula guard prefixes `'` to any text cell starting with `-` or `+`. A numeric column must be declared `kind: "decimal"` or negative values will be written as text.
