# nfe-tests — adversarial tests for the NF-e upload parser

Lane: implementation. Writable ownership: `tests/unit/nfe.test.ts` (+ this report). Nothing else was modified.
No commit, no branch switch, no `npm install`. Probe scripts lived in `/tmp/nfe-tests-probe/` (not in the repo).

## Outcome

`tests/unit/nfe.test.ts` — 1,513 lines, 288 tests, sha256 `c11a3c335475c5449b5fbb9cd8f942d7d9ee4ceb2f65e2ede3e099f12b35b900`.
It is written against the real implementation in `src/modules/nfe/` (it existed), not against the proposed interface in `validation/nfe-threat-model.md` §9. The cases follow the threat model's controls C1–C10 and acceptance checks §8.1–8.8; the names follow the implementation, as §9 asks.

Of the 288 tests, 280 are ordinary assertions and **8 are `it.fails` markers for known gaps** (listed below). An `it.fails` test passes while the gap exists and goes red when it is fixed, at which point it should be flipped to `it`.

## Verified facts

- `npx vitest run tests/unit/nfe.test.ts`: 288 passed, 4 consecutive runs, 652–933 ms test time.
- `npx vitest run` (whole suite as it stood): 14 files, 559 tests, all passed.
- `npx tsc --noEmit --incremental false -p tsconfig.json`: exit 0, no output.
- `vitest.config.ts` at HEAD includes only `tests/unit/**/*.test.ts`, so the module-local `src/modules/nfe/__tests__/nfe.test.ts` (sha256 `891ca206…daf5`, 84 tests) was not collected by `npm test` when I started. During this session another lane changed the working-tree `vitest.config.ts` (uncommitted) to also include `src/**/*.test.ts(x)`; with that change both NF-e suites run (84 + 288).
- Implementation under test (sha256, matches the table in `swarm/wiki/nfe-parser.md`): `parse.ts` `56c14fe1…c515`, `xml-scan.ts` `1f9324bb…2b57`, `extract.ts` `059e926c…ce1e`, `mask.ts` `92da0413…1b26`, `money.ts` `b75b56c0…e001`, `facts-draft.ts` `5841d0c5…02e4`, `dom-adapter.ts` `b66216647…8ab5`, `limits.ts` `3a4fad96…9b0c`. Fixtures: `nfe55-procnfe-synthetic.xml` `aa4b8bc6…f333`, `nfce65-cpf-synthetic.xml` `05ccf1f6…4d7a`. Threat model: `validation/nfe-threat-model.md` `e3642b6a…21d2`.
- The three fixture CNPJs start with `99` and pass check-digit validation (computed in the test, TM 8.8).

## What the suite covers

| Area | Tests | Notes |
|---|---|---|
| DTD / XXE / entity expansion (C1) | 68 parameterised + 5 | Internal, external `file:`/`http:`, PUBLIC, parameter entities, OOB chain, external DTD, case/whitespace variants, DTD in comment/CDATA, billion laughs, the four quadratic payloads of TM §3.2, custom/HTML/prototype-named entities, bad character references, raw control chars, PIs, XInclude, non-UTF-8 declarations. Each case asserts the exact code, the constant message, the same verdict via `parseNfeBytes`, and **zero calls to an injected DOMParser spy** (TM 8.1). |
| Malformed / not an NF-e (C4, C9) | 54 parameterised + 4 | TM §3.3 rows, tag/attribute syntax errors, bad XML declarations, binary/JSON/HTML/SVG/CT-e/NFS-e, zero or two `infNFe`, batches, unsupported models. Junk and non-string arguments never throw. Error results contain no input substring. |
| Oversize and resource limits (C2) | 13 | Exact byte boundary (limit accepted, limit+1 rejected), UTF-8 vs UTF-16 counting, limits can only be tightened, depth 25/5,000/100,000, 120,000-element flood, 17 attributes, 991 items, text truncation, 14 pathological inputs each under 5 s, 990-item document. |
| Bytes and files | 15 + 18 parameterised | UTF-16/32 with and without BOM, Latin-1, overlong, CESU-8, truncated sequences; file size/extension/MIME rejected with `arrayBuffer()` call count 0 (TM 8.2); lying `size`; rejecting and throwing readers; real `Blob`. |
| Masking / PII (C6, C7) | 17 + 17 parameterised | 34 fixture needles absent from the serialised result and from the facts draft; no run of 11+ digits; constant masks; malformed and hostile identifiers masked, not echoed; access-key mask; date reduction; free-text scrubbing end to end; truncation cannot expose digits; key-name snapshot (TM 8.7); unknown elements ignored; prototype-pollution immunity. |
| Extraction and field validation | 9 + 22 parameterised + 7 | Declared values as exact strings, 22 bad number shapes (TM 8.5), 25 code-field shape checks, warning cap of 50, warning fields are parser-built paths. |
| DOMParser cross-check (C3, C4) | 10 | Fake DOM built from the scanner tree: agreement, `application/xml` only, BOM/CRLF normalisation, disagreement on 5 fields, `parsererror` signal, doctype/PI/entity-reference nodes, throwing parser, depth and attribute limits on the DOM side. |
| Facts draft / product boundary (C10) | 6 + 2 | Always `draft_requires_human_confirmation`; `lc214_reduction_pct` and `selective_tax_category` always null; no CBS/IBS/IS key or declared reform amount in the draft; refuses to guess on ambiguity. |
| Module hygiene (C8) | 6 | Static scan: no network/storage/logging/HTML-sink primitive, no outside import, no float arithmetic in parser files, no rate constant / split-payment / penalty wording. |

No test computes or asserts a tax amount. Amounts are compared as declared strings.

## Gaps found in the implementation (each has an `it.fails` test)

1. **Namespace is not checked (threat model C5, TM 8.4).** `<NFe xmlns="urn:evil">…` and an `NFe` with no namespace both parse OK. The scanner drops prefixes and `xmlns` attributes, so the extractor cannot see the namespace. Two tests.
2. **10-digit phone numbers survive in `xProd`/`natOp`.** `scrubFreeText("FONE 1130000000 FIM")` is returned unchanged; `"tel (11) 3000-0000"` too. The digit-run rule starts at 11 digits (`mask.ts`, `LONG_DIGIT_RUN`). Two tests.
3. **Comma-separated e-mail list leaks the second domain.** `"dois a@b.example,c@d.example"` → `"dois [e-mail omitido]@d.example"`. One test.
4. **Lone UTF-16 surrogate accepted** in a pasted string (`"A\uD800B"` comes back in `xProd`). Not reachable through `parseNfeBytes` (strict UTF-8 decode rejects it). One test.
5. **`parseNfeBytes(null)` throws `TypeError`** (`parse.ts:54`, `bytes.byteLength`) instead of returning a coded rejection. Not reachable through `readNfeFile`. One test.

Not gaps, but differences from the threat model worth a decision (no failing test):

- Size cap is 2 MiB (`limits.ts`), the threat model recommends 1 MiB (C2). The suite checks both the 2 MiB default boundary and the 1 MiB boundary with a tightened limit.
- Numeric shape is up to 15 integer digits; the threat model says 13.
- `<?xml version="1.1"?>` is accepted.
- A duplicated group (`ide`, `total`) is not rejected: the first copy wins. The test pins "first wins" so a decoy appended later cannot override.
- `xProd` is returned as decoded text, so `&lt;img src=x onerror=…&gt;` comes back as `<img src=x onerror=…>`. Correct for data; the UI must render it as text (never `dangerouslySetInnerHTML`). The module-local test's "no `<` in the result" holds only for the fixtures.

## Unverified

- No real `DOMParser` was used. The cross-check tests use a fake DOM derived from the scanner's own tree, so they test the adapter and the comparison logic, not agreement with a browser. The parser lane reports a headless-Chrome run in `swarm/wiki/nfe-parser.md`; I did not repeat it.
- TM §8.9–8.13 (Playwright: zero network requests, storage, console, responsiveness) are out of this file's reach and were not run.
- `NfeUpload.tsx` is only scanned as text; it was never rendered.
- IBS/CBS/IS element names in the fixtures and extractor are unvalidated against the official XSD (stated by the parser lane); my tests assert the extractor's behaviour on those names, not their correctness.
- Timing bounds (5 s) were chosen for a shared VM; observed worst case for the whole 14-input pathological test was 302–436 ms.

## Dead ends

- Testing against the threat model's proposed interface (`precheckNfeText`, `maskCnpj`, `NfeResult.data`): dropped, the implementation uses different names and §9 defers to it.
- Asserting "no `<` in any result": false by design once `xProd` contains escaped markup.
- Asserting ` ${key}` (leading space) is refused by `maskAccessKey`: it is trimmed and masked, which is safe; removed.

## Integration risks

1. If the parser lane fixes any of the five gaps, the matching `it.fails` test turns red. That is intended; change `it.fails` to `it`.
2. The suite reads `src/modules/nfe/fixtures/*.xml` and scans `src/modules/nfe/*.ts(x)` from disk. Moving or renaming those breaks it.
3. Key-name snapshots (summary, item, totals, tax groups, facts draft) fail on any added or removed field. That is the allow-list check (TM 8.7); update the list deliberately.
4. `DEFAULT_LIMITS` values are pinned. Lowering the cap to 1 MiB requires updating one assertion and the boundary test.
5. The hygiene scan bans `Math.round`/`toFixed`/`parseFloat` in the module's `.ts` files and wording such as `split payment`, `75%`, `0.265` in all module sources; a comment containing those strings would trip it.
6. One test temporarily sets and deletes `globalThis.DOMParser` (in a `try/finally`); it assumes the vitest environment stays `node`.
