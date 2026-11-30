# nfe-completion — NF-e parser hardening (second pass)

Lane: implementation. Writable ownership: `src/modules/nfe/**`, `tests/unit/nfe.test.ts`, this report. Nothing else was modified. No commit, no branch switch, no `npm install`, no artifact regeneration, not integrated into ProductApp.

## Verdict

The parser module is green as a library: all eight `it.fails` gap markers from the first pass are closed and are now ordinary assertions. **It is not ready to enable in production.** The blockers are outside the parser: there is no engine path behind an uploaded note, the picker was never rendered or styled, and the browser acceptance checks of the threat model (§8.9–8.13) were never run. Recommendation: keep NF-e hidden.

## Changes

| File | Change | sha256 after |
|---|---|---|
| `src/modules/nfe/xml-scan.ts` | Real namespace resolution (scoped prefix map; `XNode.ns`); namespace well-formedness errors → `MALFORMED`; prefixed attributes validated then dropped; lone surrogates → `FORBIDDEN_CHAR`; XML 1.1 declaration → `MALFORMED` | `0e6be5755aad90f21df8ddd6ec99aceed8785aec85c8e931664614629eba2564` |
| `src/modules/nfe/extract.ts` | Root must be in `http://www.portalfiscal.inf.br/nfe` (`WRONG_NAMESPACE`); every lookup matches local name **and** namespace; `Signature` only in XML-DSig namespace; a repeated single-occurrence element → `DUPLICATE_ELEMENT`; second `infNFe` checked under envelopes too | `4f31135aba9a58de2f532611fc32c3d3ea1a7922eac074d43b10f096ad87cfba` |
| `src/modules/nfe/dom-adapter.ts` | Reads `namespaceURI`; same attribute rule as the scanner | `940d2aa45f3be06b8de3f1160158b889a48bc08848492143e3ee32152cfc6f2d` |
| `src/modules/nfe/mask.ts` | Digit-run mask from 11+ to 8+ digits with `( ) . - / space` separators; e-mail rule stops at list separators plus a final `@domain` sweep | `da31a171cb6dd4ce70df7dc4b9f0630d3d9c23d88a84a7d1441c87f1d46b50c2` |
| `src/modules/nfe/parse.ts` | `parseNfeBytes` rejects any non-`Uint8Array` with `READ_FAILED`; all three entry points tolerate `null` options | `de6d678a554402e2180371d1e00b54c6c23114eb9657e5ca51343ff0c2e55f18` |
| `src/modules/nfe/money.ts` | Integer part capped at 13 digits (was 15) | `3752bce7730e1c9edb68f26e14e617b3dace8ff953853170e461cc2cb03d2f68` |
| `src/modules/nfe/types.ts` | `XNode.ns`; error codes `WRONG_NAMESPACE`, `DUPLICATE_ELEMENT` | `b4fd580dcbdb7d0ee15899bcea6fc46ed62838fcf80d878c7ccbf02a09267c8c` |
| `src/modules/nfe/limits.ts` | Messages for the two new codes; comment on the size cap (value unchanged) | `dbd166d3947f8253eaa36054f10291b0837389dc80591f82d43345268430c347` |
| `src/modules/nfe/__tests__/nfe.test.ts` | Namespaces added to five namespace-less test documents; fake DOM carries `namespaceURI`; 13-digit amount | `5203b5e4b9ba7230e8085fc2be6a400722b6bb440442e98a18f5ab5a15522d63` |
| `tests/unit/nfe.test.ts` | 8 `it.fails` → assertions; new C5 namespace block (7 tests), duplicate-element test, byte-entry misuse test, scrub tests; 1,655 lines | `de5dda3cb4a28190ca4d66686f2a46d1964cfc136555c784e794ac068988b889` |

Unchanged: `index.ts`, `facts-draft.ts`, `NfeUpload.tsx`, `fixtures/*` (hashes as in `swarm/wiki/nfe-parser.md`). Reproduce: `find src/modules/nfe tests/unit/nfe.test.ts -type f | sort | xargs sha256sum`.

API change for integrators: two new `NfeErrorCode` values. `XNode` gained a required `ns` field (internal tree type; only matters to code that builds `XNode` by hand). The summary shape (`somi.nfe-summary/1`) is unchanged.

## Verified facts

- `npx vitest run tests/unit/nfe.test.ts src/modules/nfe`: 2 files, **379 passed (295 + 84), 0 failed, 0 `it.fails`**, four consecutive runs, 629–744 ms for the 295-test file.
- `npx tsc --noEmit --incremental false -p tsconfig.json | grep -i nfe`: no output. The project-wide typecheck is not clean, for reasons in other lanes' files (`src/modules/duel/*` missing `within_tolerance`; `swarm/brand/somi-lp/**` unresolved imports).
- **Real DOMParser agreement, headless Chrome for Testing 156.0.8078.47**, page under CSP `default-src 'none'; script-src 'unsafe-inline'`, one run: 26/26 documents returned the expected code with the scanner-only and scanner+DOM paths agreeing; every accepted document reported `engine: "scanner+dom"`. 5/5 tree-level comparisons (name, namespace, attributes, text) between `scanXml` and `domToXNode(new DOMParser())` were identical, including prefix redeclaration and `xmlns=""`. `performance.getEntriesByType("resource").length` was 0. Harness in `/tmp/nfe-completion/` (ephemeral, not in the repo): `entry.ts` `e358363a…93fc`, `build.cjs` `565a948d…7db5`, `page.html` `e49f8d7f…3261`, `out.json` `5e0e365d…cd7c`.
- The seven namespace constructs the scanner rejects as `MALFORMED` (unbound element/attribute prefix, `xmlns:x=""`, rebinding `xml`, declaring `xmlns`, the xmlns namespace as default, two prefixes giving one expanded attribute name) also produce `parsererror` in Chrome. The scanner is not stricter than the browser on those.
- Closed gaps, each with a passing test in `tests/unit/nfe.test.ts`:
  1. C5 / TM 8.4: foreign namespace, no namespace, near-miss URIs (trailing slash, case, `https`, `/cte`) → `WRONG_NAMESPACE`.
  2. Elements outside the NF-e namespace are invisible: a foreign `NFe` in a genuine envelope is `NOT_NFE`; foreign `ide`/`emit`/`det`/`total`/`vProd` decoys neither override nor count.
  3. `x:Id` can no longer shadow `Id` (previously attributes were keyed by local name, last one won in both parsers, so the cross-check did not catch it).
  4. Duplicate `ide`, `total`, `ICMSTot`, `emit`, `dest`, `prod`, `imposto`, `Signature`, `protNFe`, a second ICMS variant, and duplicate leaves (`mod`, `vNF`, `CNPJ`) → `DUPLICATE_ELEMENT`. First-wins is gone.
  5. 10-digit and punctuated phone numbers, 8-digit local numbers and CEPs are masked in `xProd`/`natOp`.
  6. Every address of an e-mail list is masked for `, ; / :` and space separators and inside brackets/quotes.
  7. Lone UTF-16 surrogates in pasted text → `FORBIDDEN_CHAR`; well-formed pairs are kept.
  8. `parseNfeBytes(null | string | ArrayBuffer | Uint16Array | DataView | …)` → `READ_FAILED`, never a throw.
- The already-existing guarantees still hold under the same tests: DTD/entity/XXE/PI/XInclude refused before any DOMParser call (68 parameterised cases with a zero-call spy), constant error messages with no document content, allow-list key snapshot, no fixture identifier in the serialised result, module hygiene scan (no network/storage/logging/HTML sink).

## Measurements

Single runs on a shared VM; indicative only.

| What | Value | Source |
|---|---|---|
| 990-item note built from the NF-e 55 fixture item (with IBS/CBS groups) | 1,402,182 bytes indented; 1,176,462 bytes with inter-element whitespace removed | vitest assertion output during this session |
| Same note, Chrome, scanner + DOM cross-check | 573.4 ms | `/tmp/nfe-completion/out.json` |
| NF-e 55 fixture, Chrome, with cross-check, first call | 9.2 ms | same |
| Pathological-input test (14 inputs) | 320 ms | vitest |

## Decisions that differ from the threat model

- **Size cap stays 2 MiB** (TM C2 suggests 1 MiB). I set it to 1 MiB and reverted: the layout-maximum synthetic note above does not fit. A test now pins that this note is `TOO_LARGE` under a caller-tightened 1 MiB and accepted by default. Whether SEFAZ would authorise a note that large was not checked.
- Now aligned with the threat model: 13 integer digits, XML 1.0 only, duplicates rejected.

## Unverified / inference

- The "occurs at most once" rule behind `DUPLICATE_ELEMENT` and the 13v2 amount width come from recollection of NF-e layout 4.00, not from an XSD read in this session. If a group read by the extractor may legally repeat, valid notes would be refused.
- `IBSCBS`, `IS`, `IBSCBSTot`, `ISTot`, `vNFTot` element names remain unvalidated against the official XSD (unchanged from the first pass).
- Firefox and Safari were not run. Chrome only.
- No real-world NF-e was tested (clean-room rule). ISO-8859-1 files and non-ASCII element names are refused by design.
- `NfeUpload.tsx` was not rendered and is not styled to the Lime/Somi tokens.
- TM §8.9–8.13 (Playwright: zero requests during upload, storage, console, responsiveness) were not run; the three NF-e e2e tests in `tests/e2e/chaos.spec.ts` (lines 450, 469) still skip because the UI is hidden.
- The digital signature is not verified and no XSD validation is done; the module says so through `SIGNATURE_NOT_VERIFIED`.

## Dead ends

- 1 MiB default cap: reverted, see above.
- Bundling with esbuild for the Chrome run: no `esbuild` package directory in `node_modules` at the time. Used `typescript.transpileModule` plus a 10-line CommonJS loader in `/tmp/nfe-completion/build.cjs` instead.

## Integration risks

1. **No engine path.** `draftOracleFacts` yields a draft input for contabench; the shipped product is static presets. Enabling upload without a contabench-backed result would either show nothing or tempt a second calculator. This is the main reason to keep it hidden.
2. **Over-masking.** Any run of 8+ digits in `xProd`/`natOp` becomes `[número omitido]`, including long part numbers, dates written as `2026-06-15` and embedded NCMs. Shorter numbers survive (tested). Display-only fields; structured `ncm`/`cfop` are unaffected.
3. `xProd` is decoded text and may contain `<`; the UI must render it as text, never as HTML.
4. Any consumer with an exhaustive `switch`/`Record` over `NfeErrorCode` needs the two new codes. No file outside the module imports it today (`grep -rn "modules/nfe" src` outside the module: none).
5. Warnings (`SIGNATURE_NOT_VERIFIED`, `NO_PROTOCOL`, `NOT_AUTHORIZED_STATUS`, `HOMOLOGATION`, `TOTAL_MISMATCH`) must be shown if the feature is ever enabled.
6. Whole-suite `npx vitest run` during this session: 7 of 15 files failing (5 failed tests, 513 passed), none in this lane. The ones I saw named: `tests/unit/artifactSchemas.test.ts` (5 failures in `duel-replay.json` / `eval-scorecard.json` checks) and suites collecting 0 tests under `src/components/a11y`, `src/modules/proof-dag`, `src/modules/duel`, `src/modules/scenario-lab`. Other lanes were editing those areas; not investigated.

## What enabling would still require

1. A decision on what an uploaded note produces, using contabench only.
2. A styled, rendered picker with loading/error states and the warnings surfaced.
3. TM §8.9–8.13 in Playwright against a production build, plus Firefox and Safari parity for the cross-check.
4. The reform group names and the single-occurrence list checked against the official XSD.
5. Independent verification per `contracts/release-contract.json` (`promotion_bar.layer1`); this lane's own tests do not count.
