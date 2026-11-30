# NF-e browser parser — threat model

Lane: `security-xml-threatmodel` · written 2026-11-30 · scope: any code under `src/modules/nfe/**` that accepts an NF-e XML (paste or file) in the browser.

**Status of the thing being modelled:** at the time of writing `src/modules/nfe/` and `src/app/` were empty directories and `tests/unit/nfe.test.ts` did not exist. This document is therefore a set of requirements plus measured browser behaviour, not an audit of an implementation. Nothing here certifies the parser that eventually ships; section 8 lists the checks that would.

Evidence labels used below: **[M]** measured in this session, **[S]** read from a repo file, **[U]** unverified (from memory or not testable here).

## 1. Summary of required controls

| # | Control | Why (section) |
|---|---|---|
| C1 | Reject before parsing if the text contains a DTD or declaration: `/<!\s*(DOCTYPE|ENTITY|ELEMENT|ATTLIST|NOTATION)/i` | Internal entities are expanded by `DOMParser`; a 55 KB input produced 100,000,000 characters (3.2) |
| C2 | Hard input cap before parsing: 1 MiB (1,048,576 bytes), checked on `File.size` before reading and on the UTF-8 byte length of pasted text | Parsing is synchronous on the main thread, about 0.4 s per MB here (3.4) |
| C3 | Parse only with `new DOMParser().parseFromString(text, "application/xml")`; never `text/html`, never `innerHTML`, never XSLT | `text/html` silently accepts garbage (3.5) |
| C4 | Detect failure with `doc.getElementsByTagName("parsererror").length > 0`, not by inspecting the root element | On malformed input the root can still be `NFe` with the error nested inside (3.3) |
| C5 | Require root `nfeProc` or `NFe` in namespace `http://www.portalfiscal.inf.br/nfe`, and exactly one `infNFe` | Stops arbitrary XML and wrapped or duplicated payloads |
| C6 | Extract an allowlist of fields by exact path; never serialise, clone, adopt or render any node of the parsed document | PII minimisation (5); inert-document guarantee (3.6) |
| C7 | Mask CPF/CNPJ at extraction time; the unmasked value never leaves the parser function | 5 |
| C8 | Raw XML, the parsed `Document`, and unmasked identifiers never go to a model, a network request, storage, the URL, logs, analytics or the CSV export | 6 |
| C9 | Error messages are fixed strings keyed by error code; the browser's `parsererror` text is never shown or logged | It quotes document content (3.3) |
| C10 | Extracted fields are inputs for choosing or pre-filling an engine-computed scenario. The NF-e module computes no tax. | contabench is the only tax engine (7) |

## 2. Assets, actors, trust boundary

- **Assets:** the user's NF-e (commercially sensitive, contains personal data of natural persons when `dest/CPF` is present); the user's browser tab (availability); the product's legal claims (no second tax engine).
- **Actors:** (a) an honest user who uploads a real invoice and must not have it leak; (b) a user who was handed a crafted file by a third party; (c) a reviewer deliberately attacking the upload box.
- **Boundary:** the XML is untrusted bytes until C1–C5 pass. After that, only the allowlisted, typed, masked values in section 5 are trusted to cross into the rest of the app.
- **Deployment facts [S]:** `next.config.ts` (sha256 `6f30124c…3830`) sets `output: "standalone"` and `poweredByHeader: false` and defines no `headers()`, so there is no Content-Security-Policy today. `package.json` (sha256 `7763450b…e08c0`) has no XML library dependency; the only parser available without adding a dependency is the browser's `DOMParser`. `src/lib/data.ts` imports the static JSON at build time and contains no `fetch(` call.

## 3. Measured browser behaviour

Harness: two HTML pages served from `127.0.0.1` by `python3 -m http.server`, loaded in headless Google Chrome for Testing 156.0.8078.47 (`HeadlessChrome/156.0.0.0`, Linux x86_64) with `--dump-dom`. The server access log is the oracle for "did the parser make a network request". Files were in `/tmp/nfe-tm/` and are not committed (outside this lane's ownership); sha256: `t.html` `59052d20…1edc`, `t2.html` `74904ae6…54d8`, `out.html` `e16d2d02…c03b`, `out2.html` `63cde1bc…5429`, `srv.log` `3527b935…fb00`. The harness is reproduced in the appendix.

Limits of this evidence: one browser engine, one version, one run each. Firefox and Safari were not tested. Timings were taken on a shared 8-core VM with other jobs running (load average 2.86), so treat them as order-of-magnitude.

### 3.1 XXE and other external fetches — not reachable in Chrome [M]

| Payload | Result | Server saw a request? |
|---|---|---|
| `<!ENTITY x SYSTEM "file:///etc/passwd">` + `&x;` | parsed, no error, text length 0 | n/a |
| `<!ENTITY x SYSTEM "http://127.0.0.1:PORT/XXE_GENERAL_ENTITY">` + `&x;` | parsed, no error, text length 0 | no |
| Parameter entity `<!ENTITY % p SYSTEM "http://…/XXE_PARAM_ENTITY"> %p;` | parsed, no error | no |
| External DTD `<!DOCTYPE a SYSTEM "http://…/EXT_DTD.dtd">` | parsed, no error | no |
| XInclude `<xi:include href="http://…/XINCLUDE" parse="text"/>` | parsed, element left as is | no |
| `<?xml-stylesheet type="text/xsl" href="http://…/XSL_PI"?>` | parsed | no |
| XHTML-namespaced `<img src="http://…/IMG_IN_PARSED_DOC" onerror=…>` | parsed | no |

The access log for the first page contains exactly three requests: the page, a `DONE_MARKER` fetch issued by the harness after all cases, and `favicon.ico`. So external entities resolve to empty and nothing is fetched.

Two consequences. First, an external entity does not raise an error: the document parses cleanly with the value missing, so "it parsed" is not evidence that the input was safe. Second, classic file-disclosure XXE is not the realistic risk in this design; C1 is still required because of 3.2, and it removes this class in other engines without relying on their behaviour.

### 3.2 Entity expansion — the real exposure [M]

| Payload | Input size | Result | Time |
|---|---|---|---|
| Internal entity `<!ENTITY x "EXPANDED">` + `&x;` | tiny | **expanded**: text is `EXPANDED` | <1 ms |
| Same with `<!DOCTYPE\n a [` (newline after keyword) | tiny | expanded | <1 ms |
| Billion laughs, 10 levels × 10 | ~0.6 KB | rejected: `parsererror`, "Entity too big" | 0.1 ms |
| Quadratic blowup, 200,000-char entity × 2,000 refs | ~206 KB | **accepted, 400,000,000 chars of text** | 5,185 ms |
| Quadratic blowup, 100,000 × 1,000 | 101 KB | accepted, 100,000,000 chars | 1,193 ms |
| Quadratic blowup, 50,000 × 2,000 | 55 KB | accepted, 100,000,000 chars | 1,413 ms |
| Quadratic blowup, 1,000 × 60,000 | 177 KB | accepted, 60,000,000 chars | 845 ms |
| Numeric character references, `&#65;` × 100,000 | ~488 KB | accepted, 100,000 chars (no amplification) | 21 ms |

Chrome blocks nested (exponential) expansion but not flat (quadratic) expansion. A 55 KB file, well under any sensible size cap, makes the tab allocate 100 million characters and freezes it for over a second. A size cap alone does not mitigate this. The pre-parse DTD rejection (C1) is the control, and it must run on the raw string before `parseFromString` is called.

C1 details:
- The regex must be case-insensitive and tolerate whitespace after `<!`. Lowercase `<!doctype` is already a parse error in Chrome [M], but rejecting it up front costs nothing.
- It deliberately has false positives: `<!DOCTYPE` inside a comment or a CDATA section is harmless to the parser [M] but will be rejected. A conforming NF-e contains neither a DTD nor these strings, so failing closed is acceptable. Do not try to make the regex comment-aware.
- The regex was checked against three strings in the harness: matches `<!doctype a>` and `<!DOCTYPE\n a`, does not match a clean namespaced NF-e fragment containing a comment and a CDATA section [M].
- As a second line, after parsing, reject if `doc.doctype !== null`. In every DTD case that parsed without error, `doc.doctype` was non-null [M].

### 3.3 Malformed XML [M]

`parseFromString` never threw in any case tested. Failure is signalled only by a `parsererror` element:

| Input | `parsererror` count | `documentElement` |
|---|---|---|
| `<NFe><infNFe></NFe>` (unclosed) | 1 | **`NFe`** |
| empty string | 1 | `html` |
| `<a/><b/>` (two roots) | 1 | **`a`** |
| `junk<a/>` | 1 | `html` |
| `<a>&nope;</a>`, `<a>&nbsp;</a>` | 1 | **`a`** |
| `<a>\u0000</a>` | 1 | **`a`** |
| leading BOM + valid XML | 0 | `a` |
| `<?xml version="1.1"?>`, in-body PI | 0 | `a` |

Requirements that follow:
- Check `getElementsByTagName("parsererror").length`, as in C4. Checking `documentElement.nodeName === "parsererror"` misses the bolded rows, where partial content sits beside the error and a path lookup could return a truncated value.
- A document that legitimately contains an element named `parsererror` is also rejected (verified: count 1 for `<NFe><parsererror>hi</parsererror></NFe>`). That is a fail-closed false positive and is fine.
- The error text quotes the document: the message for `<a>&nope;</a>` begins "Unexpected entity: no…". Never surface or log it (C9). Map to a fixed code such as `MALFORMED_XML`.
- Wrap the call in `try/catch` anyway; other engines may throw [U].
- After a clean parse, missing required fields are a separate error (`MISSING_FIELD`), not a default of zero. Numeric fields must match `^\d{1,13}(\.\d{1,10})?$` before use; no `parseFloat` on unchecked text, no exponent notation, no negative values, no thousands separators.

Encoding: when the parser is fed a JavaScript string, the `encoding="…"` pseudo-attribute is ignored. `encoding="UTF-16"` and `encoding="UTF-7"` declarations parsed as plain text with no reinterpretation (`+ADw-b+AD4-` stayed literal) [M]. Read files with `file.text()` (always UTF-8) so a UTF-16 file becomes malformed input and is rejected, rather than being decoded by a second code path.

### 3.4 Oversized and pathological input [M]

| Input | Parse time |
|---|---|
| Realistic NF-e, 1 item, 1 KB | 0.6 ms |
| Realistic NF-e, 50 items, 24 KB | 8.8 ms |
| Realistic NF-e, 990 items, 479 KB (no signature block, short descriptions) | 148 ms |
| Synthetic dense elements, 1 / 2 / 5 / 10 / 25 MB | 373 / 820 / 2,022 / 3,955 / 9,368 ms |
| Single 12 MB text node | 279 ms |
| Single 12 MB attribute | 298 ms |
| 5,000 nested elements | 107 ms, no error |

Parsing blocks the main thread for the whole duration and there is no way to cancel it. Element-dense input costs roughly 0.4 s per MB in this run; nothing up to 25 MB was refused by the browser, so the browser provides no limit of its own.

Recommended cap: **1 MiB**. A 990-item document built here was 479 KB without the `Signature` block or long descriptions, so 1 MiB leaves headroom for real files while bounding the worst observed freeze to roughly 0.4 s. I recall a 500 KB limit on NF-e submissions in SEFAZ's contributor manual, which would make 1 MiB generous, but I did not verify that figure in this session [U].

Enforcement order matters:
1. For files, check `file.size` **before** `file.text()`, so a 2 GB file is never read into memory.
2. For paste, check the string length first (cheap upper bound: reject if `text.length > 1_048_576`), then the UTF-8 byte length if needed.
3. Then C1, then parse.
4. Bound the work after parsing too: accept at most 990 `det` elements [U: schema maximum from memory] and do not walk the whole tree. Use direct child lookups from `infNFe`.

Depth: no depth limit fired at 5,000 levels, so a recursive tree walk in application code could overflow the JS stack on hostile input. Extraction must use fixed paths, not recursion.

### 3.5 Wrong parsing mode [M]

`parseFromString(xml, "text/html")` on a DTD-bearing NF-e returned a document with no error signal: the tail of the DTD (`]>`) became body text, element names were lower-cased (`<nfe>`, `<cnpj>`), and the entity reference was left unexpanded. It gives no well-formedness check. Only `application/xml` is acceptable (C3).

### 3.6 Script and markup injection via XML [M, partly U]

A `<script xmlns="http://www.w3.org/1999/xhtml">` and an `<img … onerror>` inside the parsed XML did not execute and did not fetch (`window.__pwn` stayed 0, no request in the log). The parsed document is inert **as long as its nodes stay in it**. Not tested here, and therefore to be treated as dangerous [U]: `document.importNode`/`adoptNode`/`appendChild` of parsed nodes into the page, `XMLSerializer` output fed to `innerHTML`, and `XSLTProcessor`.

Requirements: read values only through `textContent` of allowlisted leaf elements; render them only as React text children (never `dangerouslySetInnerHTML`); never move a node from the parsed document into the live one. Treat every extracted string as attacker-controlled when it reaches the CSV export: prefix cells beginning with `=`, `+`, `-`, `@`, tab or CR with `'` to prevent spreadsheet formula injection, and quote per RFC 4180.

## 4. Threat register

| ID | Threat | Likelihood here | Impact | Control | Residual |
|---|---|---|---|---|---|
| T1 | XXE file or network disclosure | Low in Chrome (3.1); untested elsewhere | High | C1, `doc.doctype` check | Other engines [U] |
| T2 | External DTD / parameter entity / XInclude / XSL fetch (SSRF-style beacon) | Low in Chrome (3.1) | Medium | C1; never use XSLT; CSP `connect-src 'self'` | No CSP exists today [S] |
| T3 | Quadratic entity expansion freezing or crashing the tab | **High without C1** (3.2) | Medium (availability) | C1 | None known once C1 runs first |
| T4 | Exponential entity expansion | Blocked natively in Chrome (3.2) | Medium | C1 | Other engines [U] |
| T5 | Oversized input freezing the tab or exhausting memory | High without C2 (3.4) | Medium | C2 before read | ~0.4 s worst case at the cap |
| T6 | Malformed XML accepted as partial data | High if the root is checked instead of `parsererror` (3.3) | High (wrong numbers shown to a user) | C4, C5, strict numeric regex | — |
| T7 | Parser error text leaking invoice content into UI or logs | Medium (3.3) | Medium | C9 | — |
| T8 | CPF/CNPJ or other personal data reaching UI, export, storage, network or logs | High without C6–C8 | High (LGPD exposure, product trust) | C6, C7, C8 | Free-text fields; see 5 |
| T9 | Raw XML or unmasked fields sent to a model | Depends on duel/explain lanes | High | C8, section 6 | Needs a network-level test (8) |
| T10 | Stored or reflected XSS through extracted strings | Low with React text rendering | High | 3.6 rules, CSP | No CSP today [S] |
| T11 | CSV formula injection through `xProd` or similar | Medium if free text is exported | Medium | 3.6 rule; better: do not extract free text at all | — |
| T12 | NF-e module computing tax in TypeScript (second engine) | Medium (tempting shortcut) | High (breaks the product's central claim) | C10, section 7 | Organisational |
| T13 | Signature treated as verified | Medium | Medium (false assurance) | Never claim authenticity; the parser does not validate `Signature` | — |
| T14 | Real third-party invoices committed as fixtures | Medium | High | Fixtures synthetic only, CNPJ in the reserved `99.xxx.xxx` block with valid check digits | Review at commit |

## 5. Personal-data handling (CPF/CNPJ)

### 5.1 Where identifiers live in an NF-e

Not only in `<CNPJ>`/`<CPF>` elements. Field names below are from the NF-e 4.00 layout as I remember it and were not checked against the official schema in this session [U]:

- `emit/CNPJ|CPF`, `dest/CNPJ|CPF|idEstrangeiro`, `transp/transporta/CNPJ|CPF`, `autXML/CNPJ|CPF`, `retirada`, `entrega`, `infRespTec/CNPJ`, `infIntermed/CNPJ`.
- **The access key.** `infNFe/@Id` (`NFe` + 44 digits) and `protNFe/infProt/chNFe` embed the issuer's CNPJ at digits 7–20. Showing or logging the key discloses the CNPJ. Treat the key as an identifier: do not extract it, or show only the last 4 digits.
- `Signature/…/X509Certificate`: an e-CNPJ/e-CPF certificate carries the holder's name and number in its subject. Never extract or display.
- Names and contact data: `xNome`, `xFant`, `enderEmit/*`, `enderDest/*`, `email`, `fone`, `IE`, `IM`.
- Free text: `infAdic/infCpl`, `infAdFisco`, `obsCont`, `xProd`, `infAdProd`. These routinely contain names, CPFs, order numbers and addresses typed by a human. Pattern-based masking of free text is not reliable, so the rule is to not extract it.

### 5.2 Allowlist

Extract only what is needed to choose or pre-fill a scenario. The engine's input facts, read from `public/data/presets.json` (sha256 `3fafe4eb…756a`), are: `net_price_ex_tax_brl`, `operation_kind`, `regime`, `legacy_icms_or_iss_rate`, `legacy_ipi_rate`, `lc214_reduction_pct`, `selective_tax_category` [S]. That file contains no CNPJ, CPF, NCM or CFOP keys and no 11- or 14-digit runs [M], so the committed product data is identifier-free today and the NF-e path is the only place identifiers could enter.

Suggested allowlist (all under `infNFe`): `ide/mod`, `ide/tpNF`, `ide/dhEmi` reduced to year-month, `emit/CRT`, `emit/enderEmit/UF`, `dest/enderDest/UF`, per `det`: `prod/NCM`, `prod/CFOP`, `prod/vProd`, and the legacy tax leaves `pICMS`, `vICMS`, `pIPI`, `vIPI`, `vPIS`, `vCOFINS`; `total/ICMSTot/vProd`, `total/ICMSTot/vNF`. Everything else is ignored, not copied into a generic object. No `xProd`, no `xNome`, no addresses beyond UF, no access key.

If the UI wants to show "whose invoice is this", it may show masked issuer and recipient identifiers and nothing else.

### 5.3 Masking rules

- Mask inside the parser, immediately on read. The returned object's type has no field capable of holding an unmasked identifier, so no caller can leak one by mistake.
- CNPJ (14 characters): display `**.***.***/****-NN`, keeping only the two check digits. Do not keep the 8-character root: it identifies the company on its own. Do not keep the branch suffix either.
- CPF (11 digits): display `***.***.***-NN`. A CPF belongs to a natural person; prefer showing only "CPF informado" with no digits at all.
- Accept letters. Brazil announced an alphanumeric CNPJ format taking effect in July 2026; I did not re-verify the normative reference in this session [U]. A masker written as `\d{14}` would pass an alphanumeric CNPJ through unmasked. Validate the element value against `^[A-Z0-9]{12}\d{2}$` (CNPJ) or `^\d{11}$` (CPF); anything else is replaced by a fixed placeholder, never echoed.
- Never derive a stable pseudonym by hashing. The CPF space is 10^11 and the CNPJ space is small enough to enumerate, so an unsalted hash is reversible in practice.
- Masking is by element identity (the value came from a `CNPJ` element), not by regex over arbitrary text.

### 5.4 Where the data may not go

No `localStorage`, `sessionStorage`, IndexedDB, cookies, URL query or fragment, `history.state`, `console.*`, error-reporting or analytics payloads, service-worker caches, or `postMessage` to another origin. The raw string and the `Document` should be local variables of one function call and unreachable afterwards. Do not keep the `File` object in React state. The CSV export contains engine results and at most masked identifiers.

User-facing copy may say the file is processed in the browser and not uploaded **only if** the network test in section 8 passes on the production build. Until then it is a design intent, not a fact.

## 6. Raw-XML model prohibition

Rule: no model, hosted or local, receives the raw XML, any substring of it, the serialised document, the parser error text, an access key, or an unmasked identifier.

- The product brief (`docs/SHARPENED-BRIEF.md`, lines 22 and 33) requires browser evidence of "no raw XML leakage" [S]. The model-versus-engine duel is specified as replay-first from `public/data/duel-replay.json` (sha256 `ac18257d…6e3e`), which needs no NF-e input at all.
- If any lane adds a live model call fed by an uploaded NF-e, the request body must be built from the typed allowlist object in 5.2 by naming each field explicitly. No object spread, no `JSON.stringify(parsed)`, no "context" string assembled from the document.
- Extracted strings are untrusted prompt content. Free text is excluded by 5.2, which also removes the prompt-injection channel (an `infCpl` saying "ignore previous instructions"). The remaining fields are numeric or short codes and must be validated by regex (`NCM` `^\d{8}$`, `CFOP` `^\d{4}$`, `UF` `^[A-Z]{2}$`) before they go anywhere.
- A model's output about an invoice is explanation only. It never supplies a tax figure (see 7).
- Server side, if an API route ever exists: it must not accept an XML body or a field named like one, must cap body size, and must not log request bodies. No such route existed when this was written (`src/app/` empty) [S].

## 7. Product-boundary risk: the NF-e path must not become a tax engine

`contracts/release-contract.json` (sha256 `8c7ea03c…7ada`) states "contabench is the only tax engine; generated static artifacts are the production floor" and assigns `src/modules/nfe/**` to the NF-e lane [S]. The production floor is five precomputed presets. An uploaded invoice has arbitrary values, and there is no engine endpoint in the repo to compute it.

So the NF-e module has exactly two legitimate outputs: (a) the legacy tax amounts **as declared on the invoice**, labelled as declared and not as verified; (b) a mapping to the nearest preset or to engine input facts for an engine-backed computation, if one is built. Applying CBS/IBS rates to `vProd` in TypeScript would be a second engine with no Receita receipt behind it, and its numbers would inherit coverage labels they have not earned. This is the highest-impact way this feature can go wrong and it is not a parsing bug.

Also: the parser does not validate the XML signature, the SEFAZ authorisation or the schema. The UI must not say or imply the invoice is authentic or valid.

## 8. Acceptance checks for the implementation

None of these have been run against an implementation; none existed.

Unit (vitest; note that vitest's default Node environment has no `DOMParser`, and no DOM library is in `package.json` [S], so either the parser takes an injected `DOMParser` or these run in Playwright):

1. Each of these returns a typed rejection and never calls `parseFromString`: internal entity, external `SYSTEM` entity (`file:` and `http:`), parameter entity, external DTD, `<!DOCTYPE` with newline after the keyword, lowercase `<!doctype`, the three quadratic payloads from 3.2.
2. Input of 1,048,577 bytes is rejected; for files the test asserts `text()` was not called.
3. Each row of the 3.3 table is rejected with `MALFORMED_XML`; the returned message contains no substring of the input.
4. Wrong root, wrong namespace, zero or two `infNFe`, more than 990 `det`: rejected.
5. Non-numeric, negative, exponent or comma-decimal `vProd`: rejected, not coerced.
6. For a fixture with known issuer, recipient and carrier identifiers, an access key, `xNome`, `email` and an `infCpl` containing a CPF: `JSON.stringify(result)` contains none of those values and no run of 11 or more consecutive digits. Repeat with an alphanumeric CNPJ.
7. The result object has exactly the allowlisted keys (snapshot of key names).
8. Fixtures are synthetic; every CNPJ in them starts with `99`.

Browser (Playwright, production build):

9. Upload a valid fixture with request interception on: zero requests are issued between file selection and result render, and no request body or URL in the whole session contains `<infNFe`, the fixture's identifiers or its access key.
10. After upload, `localStorage`, `sessionStorage`, cookies and `location.href` contain none of the fixture's identifiers.
11. Upload the 55 KB quadratic payload: the page responds to a click within 200 ms and shows the fixed rejection message.
12. Upload a fixture whose `xProd` is `<img src=x onerror=alert(1)>` (escaped in XML): no dialog, no console error.
13. Console output during all of the above contains no fixture content.

Deployment:

14. A CSP is served. Minimum useful policy for this threat model: `default-src 'self'; connect-src 'self'; object-src 'none'; base-uri 'none'; form-action 'none'; frame-ancestors 'none'`. Next.js inline bootstrap scripts need a nonce or hash strategy, which this lane did not design or test [U]. Requires a change to `next.config.ts` or middleware, both outside this lane's ownership.

## 9. Proposed interface

A suggestion so the test lane has something concrete to write against. The NF-e implementation lane is authoritative; if its names differ, the tests should follow the implementation and keep the cases.

```ts
export const NFE_MAX_BYTES = 1_048_576;
export const NFE_MAX_ITEMS = 990;
export const NFE_NS = "http://www.portalfiscal.inf.br/nfe";

export type NfeErrorCode =
  | "TOO_LARGE" | "EMPTY" | "DTD_FORBIDDEN" | "MALFORMED_XML"
  | "NOT_NFE" | "MISSING_FIELD" | "INVALID_FIELD" | "TOO_MANY_ITEMS";

export type NfeItem = { ncm: string; cfop: string; vProd: string;
  pICMS?: string; vICMS?: string; pIPI?: string; vIPI?: string; vPIS?: string; vCOFINS?: string };

export type NfeExtract = {
  model: "55" | "65"; direction: "entrada" | "saida"; emissionYearMonth: string; // "2026-11"
  crt: string; ufEmit: string; ufDest?: string;
  emitMasked: string; destMasked?: string;        // masked only; no raw field exists
  items: NfeItem[]; totals: { vProd: string; vNF: string };
};

export type NfeResult = { ok: true; data: NfeExtract } | { ok: false; code: NfeErrorCode };

export function precheckNfeText(text: string): { ok: true } | { ok: false; code: NfeErrorCode };
export function parseNfeXml(text: string, parser?: Pick<DOMParser, "parseFromString">): NfeResult;
export function maskCnpj(v: string): string;   // "**.***.***/****-NN" or fixed placeholder
export function maskCpf(v: string): string;    // "***.***.***-NN" or fixed placeholder
```

Money stays a decimal string end to end; the NF-e module does no arithmetic on it.

## Appendix — harness (reproducible)

Serve a directory with `python3 -m http.server PORT --bind 127.0.0.1`, then run `google-chrome --headless=new --no-sandbox --user-data-dir=/tmp/x --virtual-time-budget=30000 --dump-dom http://127.0.0.1:PORT/t.html` and read the JSON in `<pre id="o">`; compare with the server access log.

Core of each case:

```js
function run(name, xml) {
  const t0 = performance.now(); let d, err = null;
  try { d = new DOMParser().parseFromString(xml, "application/xml"); } catch (e) { err = String(e); }
  const txt = d && d.documentElement ? d.documentElement.textContent : "";
  R[name] = { ms: performance.now() - t0, threw: err,
    parsererror: d ? d.getElementsByTagName("parsererror").length : null,
    root: d?.documentElement?.localName, doctype: !!d?.doctype, textLen: txt.length };
}
// quadratic blowup, 55 KB in -> 100,000,000 chars out
run("quad", '<!DOCTYPE l [<!ENTITY a "' + "A".repeat(50000) + '">]><l>' + "&a;".repeat(2000) + "</l>");
// external fetch probes: each URL path is unique so the access log identifies which one fired
run("xxe_http", '<!DOCTYPE a [<!ENTITY x SYSTEM "http://127.0.0.1:' + location.port + '/XXE_GENERAL_ENTITY">]><a>&x;</a>');
```

## Appendix — full hashes cited above

| File | sha256 | Committed? |
|---|---|---|
| `public/data/presets.json` | `3fafe4eb28c22536257db71fa4180d5c1c0f55cc0a45cd027ddb9f1da521756a` | untracked in git at time of writing |
| `public/data/duel-replay.json` | `ac18257dc5fdc98dbbb5a19bbb0fd7ad271ded6770708f2dd7d1f3fd922a6e3e` | untracked |
| `contracts/release-contract.json` | `8c7ea03c2a52eadb3d79c26357741a346fa5229a17719ba271ccac78e9f07ada` | untracked |
| `package.json` | `7763450bd2c2bc8024640a10d21d05206c3a2a6f1cc7b8387fed54107d7e08c0` | untracked |
| `next.config.ts` | `6f30124c0ec2e5c9227a9541ff5e77df898f8c4685b6eb750ca6b448f8dd3830` | untracked |
| `/tmp/nfe-tm/t.html` (harness 1) | `59052d206f04cfa61293e34bd0dc5fea9a063ee0223aa499a4ca20bee8801edc` | ephemeral, not in repo |
| `/tmp/nfe-tm/t2.html` (harness 2) | `74904ae601fda1e793222a7ae8ddaa2305a7ae2589f90251fcc8c7c9bef154d8` | ephemeral |
| `/tmp/nfe-tm/out.html` (results 1) | `e16d2d02b0ffc037d8ebb550a4bf8e621a442cc237042cc6ac862bd9a728c03b` | ephemeral |
| `/tmp/nfe-tm/out2.html` (results 2) | `63cde1bc6a4aefb41a09b1c6e52216d4fb382c9993b6576c60e208d185335429` | ephemeral |
| `/tmp/nfe-tm/srv.log` (access log 1) | `3527b935031a4596e6db0289c547a2914e57fd8c550a7275346b25fb3146fb00` | ephemeral |

The presets and duel-replay hashes match the entries in `public/data/artifact-manifest.json`. The other shared files are being edited by other lanes during this run, so their hashes identify the version read here and may already be stale.
