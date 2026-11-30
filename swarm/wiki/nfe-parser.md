# nfe-parser — browser-only NF-e XML utilities

Lane: implementation. Writable ownership: `src/modules/nfe/**` (+ this report). Nothing outside it was modified.
No commit, no branch switch, no `npm install`. Engine reference: contabench `9a708df` (read only).

## What was built

| File | Role | sha256 |
|---|---|---|
| `src/modules/nfe/index.ts` | public surface | `92250f7e52b61626fdf25814958cb7ae948067da6d5a37b53f2054d2a58757e0` |
| `src/modules/nfe/parse.ts` | `parseNfeXml`, `parseNfeBytes`, `readNfeFile` | `56c14fe10fc86013d0069d1c074e684ff2da5b5c7db1e0595ef066c3b36ec515` |
| `src/modules/nfe/xml-scan.ts` | strict scanner; the security gate | `1f9324bbc1314e9cc7393cdea5ddb404407ab0776ca932d2a35d950a66e02b57` |
| `src/modules/nfe/dom-adapter.ts` | optional DOMParser second opinion | `b66216647f435e59b5414222b09f4303f5f078b573273d92cbc8c497a6fc8ab5` |
| `src/modules/nfe/extract.ts` | allow-list field extraction | `059e926c173cbdaa2ad2794ba9ad7d63f35ea66671385f6052b0c41a0263ce1e` |
| `src/modules/nfe/mask.ts` | CPF/CNPJ/access-key masking, free-text scrub | `92da041354c2378cf63fc5ed73cc01e8e3bea24f1010f93bbbcbcd932a551b26` |
| `src/modules/nfe/money.ts` | exact decimal-string / centavo helpers | `b75b56c08926dabd2ecd8203a4cda2fd3c9c93fe1535705d327b07cfdd23e001` |
| `src/modules/nfe/facts-draft.ts` | `draftOracleFacts` form pre-fill | `5841d0c56dddb24ea530dab8f698dc79a5af6b1313eb054ba2ff90502dec02e4` |
| `src/modules/nfe/limits.ts` | limits, error codes, pt-BR messages | `3a4fad964ea5a074af8cd75c82a792a5f0624f144eafefa79f3f450e52339b0c` |
| `src/modules/nfe/types.ts` | types | `1222790cd7ce88ea1716de5cfcc44e344ff922b71e12107fe8d7cf8fcf1e9cbe` |
| `src/modules/nfe/NfeUpload.tsx` | minimal unstyled client picker | `49a6062cdca63beec25f7e9dbdc587de8c34223f1cb01c36338c1869dff0e14f` |
| `src/modules/nfe/__tests__/nfe.test.ts` | 84 tests | `891ca2064d2c10961157274aea0496a70aa4329bcb130095a7fb9f608df4daf5` |
| `src/modules/nfe/fixtures/nfe55-procnfe-synthetic.xml` | synthetic NF-e 55 | `aa4b8bc66943e3cec1411f5b58c6bf73779d3a061b9ff75722ead39e161cf333` |
| `src/modules/nfe/fixtures/nfce65-cpf-synthetic.xml` | synthetic NFC-e 65 | `05ccf1f641a3e5d20b9555f0ed8b436eea8efe6d540f7ea1906cbac05a462d7a` |
| `src/modules/nfe/fixtures/README.md` | fixture provenance | `0b73168c095278836df05af79afb19c2ea530a579b709920c071575a727b2ab0` |

Reproduce: `find src/modules/nfe -type f | sort | xargs sha256sum`.

### API

```ts
import { parseNfeXml, readNfeFile, draftOracleFacts, NfeUpload } from "@/modules/nfe"; // NfeUpload: "@/modules/nfe/NfeUpload"
const r = await readNfeFile(file);            // never throws
if (r.ok) { r.summary; r.warnings; r.engine } // engine: "scanner" | "scanner+dom"
else      { r.error.code; r.error.message }   // constant pt-BR text per code
const draft = draftOracleFacts(r.summary);    // status: "draft_requires_human_confirmation"
```

`NfeUpload` is not re-exported from `index.ts` (keeps the index free of `"use client"`); import it by path.

### Design

1. **The scanner is always the gate.** `scanXml` accepts only: XML declaration (UTF-8 or none), elements, attributes, text, comments, CDATA, the five predefined entities and numeric character references. Rejected with a code: any `<!` other than comment/CDATA (`FORBIDDEN_DTD`), `DOCTYPE|ENTITY|ELEMENT|ATTLIST|NOTATION` anywhere in the text even inside comments/CDATA, any named entity beyond the five (`FORBIDDEN_ENTITY`), any PI (`FORBIDDEN_PI`), non-UTF-8 declarations (`FORBIDDEN_ENCODING`), XML-illegal characters (`FORBIDDEN_CHAR`), the XInclude namespace (`FORBIDDEN_XINCLUDE`). No entity is expanded and no URL is resolved, so XXE and expansion attacks have nothing to act on.
2. **DOMParser is a second opinion, not the parser.** When `globalThis.DOMParser` exists, the already-accepted text is parsed again, reduced to the same tree shape, extracted, and the two summaries must be identical or the file is rejected (`PARSER_DISAGREEMENT`). In Node/tests only the scanner runs.
3. **Allow-list extraction.** Only fields named in `extract.ts` leave the parser. Never read: `xNome`, `xFant`, addresses, `IE`, phone, e-mail, `infAdic`, `transp`, `pag`, `cProd`, `nNF`, `serie`, `cNF`, signature/certificate material. Every value is format-checked; a bad value becomes `null` plus a warning carrying the field path, never the value.
4. **Masking.** CPF/CNPJ → constant masks (`***.***.***-**`, `**.***.***/****-**`); no digit and no hash is kept. The access key keeps UF, AAMM and model only (it embeds the issuer CNPJ). `xProd`/`natOp` are scrubbed (formatted CPF/CNPJ, alphanumeric CNPJ, any run of 11+ digits, e-mails) and truncated. `dhEmi` is reduced to a date.
5. **Limits** (callers may tighten, never loosen): 2 MiB UTF-8, depth 24, 120 000 elements, 16 attributes/element, 990 items, 4 096 chars of text kept per element. `readNfeFile` checks `size`, extension and MIME before reading a byte, then re-measures the bytes.
6. **No egress.** No network, storage, logging, `eval`, `innerHTML` or dynamic import anywhere in the module; imports are module-relative plus `react`. Enforced by two source-scanning tests.
7. **Not a tax engine.** `money.ts` validates, sums and decimal-shifts declared values; it never multiplies a base by a rate. `draftOracleFacts` pre-fills contabench `evaluate_transition` inputs and returns `null` for `lc214_reduction_pct` and `selective_tax_category` always.

## Verified facts

- **84/84 tests pass**: `npx vitest run --config /tmp/nfe-vitest.config.mjs` (throwaway config whose only purpose is `include: src/modules/nfe/__tests__/**/*.test.ts`). Covers 45 hostile/malformed inputs each mapped to its expected code, resource limits, field validation, PII absence in the serialised result, bytes/file paths, masking, decimal helpers, facts draft, module hygiene.
- **Whole-project typecheck is clean**: `npx tsc --noEmit --incremental false -p tsconfig.json` printed 0 lines at the time of the run (other lanes' files included as they stood then).
- **Parity with a real DOMParser**: the module was bundled with the repo's `esbuild` to `/tmp/nfe-chrome/` and run in headless Chrome 156 under a `default-src 'none'` CSP. Both fixtures, a BOM/CRLF/CDATA/prefixed-namespace/numeric-reference document and a 990-item document returned `engine: "scanner+dom"` with a summary identical to scanner-only. XXE, entity-expansion, stylesheet-PI, `&nbsp;` and HTML inputs were rejected before DOMParser was reached. `performance.getEntriesByType("resource").length` was 0.
- **No fixture identifier survives**: the serialised result for both fixtures contains none of 21 needles (three CNPJs, the CPF raw and formatted, company/person names, street names, three IEs, phone, `@`, invoice number, `cNF`, protocol number, signature base64), no `<`, and no `infCpl` text.
- **Draft matches the engine's own definition of net price.** `engine/contabench_vendored/rules/transition.py:179` defines `V_net = G − sub_tax − pis_cofins_tax`; the draft uses declared `vProd − vDesc − vICMS − vPIS − vCOFINS`. For the NF-e 55 fixture: `100000.00 − 0 − 18000.00 − 1353.00 − 6232.00 = 74415.00`, with `0.18`, `0.0975`, `lucro_real`, `is_export: false`.
- Fact keys drafted are the ones read at `engine/contabench_vendored/rules/transition.py:118-126` and used by the presets in `scripts/export_static_data.py:72-143`.
- `public/data/*.json` was inspected, not depended on: the module imports nothing from `src/lib` or `public/data`.

## Measurements

Single runs on the shared VM; indicative only, not a benchmark.

| What | Value | Source |
|---|---|---|
| Test file, 84 tests | 164–201 ms test time | vitest output, two runs |
| 990-item document, scanner only, Node | under the 2 000 ms assertion | test `parses a 990-item document quickly` |
| NF-e 55 fixture, Chrome, scanner only | 0.4 ms | headless run |
| NF-e 55 fixture, Chrome, with cross-check | 9.5 ms (first call, cold) | headless run |
| 990-item document, Chrome, scanner only | 35.7 ms | headless run |
| 990-item document, Chrome, with cross-check | 448.3 ms | headless run |
| Bundle of the module without React component, unminified | 36.4 kB | esbuild output |

The Chrome timings were taken with `--virtual-time-budget`, which can distort `performance.now()`; treat the ratio (cross-check costs roughly 10× the scanner) as the finding, not the absolute numbers.

## Unverified / conjecture

- **`IBSCBS`, `IS`, `IBSCBSTot`, `ISTot`, `vNFTot` element names and nesting** were written from memory of the tax-reform technical note for NF-e and were not checked against the official XSD. If the names differ, those fields come back `null`; nothing else is affected. The legacy groups (ICMS/IPI/PIS/COFINS/ISSQN/ICMSTot) follow layout 4.00, also from memory rather than a schema file.
- **Regime hint** (`CRT 3` + uniform `pPIS` 1.65 % → `lucro_real`, 0.65 % → `lucro_presumido`) is a heuristic. The NF-e does not state the IRPJ regime; the `basis` text says so and asks for confirmation.
- **Firefox and Safari** were not run. Only Chrome 156 headless was.
- **Real-world NF-e files** were not tested (clean-room rule: synthetic only). Unusual but valid constructs from ERPs may trip the strict gate; ISO-8859-1 files are rejected by design.
- **React component** `NfeUpload.tsx` typechecks but was never rendered.

## Dead ends

- Putting tests where `npm test` finds them: `vitest.config.ts` (another lane's) includes only `tests/unit/**/*.test.ts`, outside this lane's ownership. Tests stay in `src/modules/nfe/__tests__/`.
- DOMParser as the primary parser: there is no `jsdom`/`happy-dom` in `node_modules` and installs are forbidden, so the production path would have been untested in CI. Inverted to scanner-primary with DOMParser as cross-check.
- Keeping a partial CNPJ or a hash for recognisability: dropped. A hash over the CPF/CNPJ space is brute-forceable and partial digits are still identifier data.

## Integration risks

1. **`npm test` does not run these 84 tests.** Either add `"src/modules/**/__tests__/**/*.test.ts"` to `include` in `vitest.config.ts`, or add a one-line `tests/unit/nfe.test.ts` containing `import "../../src/modules/nfe/__tests__/nfe.test";`. Tests use relative imports only, so the `@` alias is not needed.
2. **The summary is a draft input, not a result.** The UI must show `draftOracleFacts` output as an editable pre-fill and must not send it to the engine without confirmation. `net_price_ex_tax_brl` ignores ST, FCP, desoneração, freight and other charges (stated in `basis`). Mixed goods+service notes, heterogeneous rates and Simples/MEI issuers come back `null` on purpose.
3. **Layer-1 feature.** Per `contracts/release-contract.json` (`promotion_bar.layer1`) NF-e upload stays hidden until independent verification passes. This lane's own tests are not independent verification.
4. **Warnings must be surfaced.** `SIGNATURE_NOT_VERIFIED`, `NO_PROTOCOL`, `NOT_AUTHORIZED_STATUS`, `HOMOLOGATION` and `TOTAL_MISMATCH` are how the module says what it cannot vouch for. A UI that drops them would overstate the document's standing. `protocolStatus` is what the file says, not a SEFAZ lookup.
5. **Egress is only guaranteed inside this module.** Whoever consumes `summary` must not post it, or the `File`, anywhere. The e2e lane should assert zero network requests during upload.
6. **Cross-check cost** on very large notes is about half a second in Chrome on the main thread. Acceptable for a one-off upload; pass `{ crossCheck: "scanner" }` if it ever matters.
7. **`BigInt`** is used through the `BigInt()` function (no literals, so `target: ES2017` compiles). Requires a browser with BigInt (all current evergreen browsers).
8. The fixtures directory contains `.xml` and a `README.md` under `src/`; Next ignores them, but a lint or secret-scan rule over `src/**` may flag the synthetic CNPJs.
