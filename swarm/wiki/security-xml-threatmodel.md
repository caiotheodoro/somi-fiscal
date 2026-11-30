# security-xml-threatmodel — lane report

Deliverable: `validation/nfe-threat-model.md`. Lane kind: research. No production code touched.

**Bottom line:** the NF-e parser did not exist when this lane ran (`src/modules/nfe/` empty), so this is a requirements document backed by measured Chrome behaviour, not an audit. The one finding that should change the implementation: `DOMParser` expands internal entities, and a 55 KB file produced 100,000,000 characters and froze the tab for 1.4 s. A size cap does not stop that; rejecting any `<!DOCTYPE`/`<!ENTITY` before parsing does.

## Verified facts

Measured in headless Google Chrome for Testing 156.0.8078.47, one run per case, pages served from `127.0.0.1`, server access log used as the network oracle. Harness and outputs were in `/tmp/nfe-tm/` (ephemeral, not committed): `t.html` sha256 `59052d206f04cfa61293e34bd0dc5fea9a063ee0223aa499a4ca20bee8801edc`, `t2.html` `74904ae601fda1e793222a7ae8ddaa2305a7ae2589f90251fcc8c7c9bef154d8`, `out.html` `e16d2d02b0ffc037d8ebb550a4bf8e621a442cc237042cc6ac862bd9a728c03b`, `out2.html` `63cde1bc6a4aefb41a09b1c6e52216d4fb382c9993b6576c60e208d185335429`, `srv.log` `3527b935031a4596e6db0289c547a2914e57fd8c550a7275346b25fb3146fb00`.

- External entities (`file:`, `http:`), parameter entities, external DTD, XInclude, `xml-stylesheet` PI and an XHTML `<img>` in the parsed document caused **no network request**. External entities resolve to empty text with no error.
- Internal entities **are expanded**.
- Nested "billion laughs" is rejected natively ("Entity too big"). Flat quadratic expansion is not: 55 KB in → 100,000,000 chars, 1,413 ms; 206 KB in → 400,000,000 chars, 5,185 ms.
- `parseFromString` never threw. Malformed input yields a `parsererror` element, and in several cases `documentElement` is still the original root (`NFe`, `a`) with the error nested inside.
- The `parsererror` text quotes document content (e.g. the undefined entity name).
- No browser-side size limit up to 25 MB. Element-dense input parsed at roughly 0.4 s/MB on the main thread (1 MB 373 ms, 10 MB 3,955 ms, 25 MB 9,368 ms). A synthetic 990-item NF-e was 479 KB and parsed in 148 ms.
- 5,000 nested elements parsed with no error.
- `encoding="UTF-16"`/`"UTF-7"` declarations are ignored when parsing a JS string.
- `<script>` in the XHTML namespace inside the parsed document did not execute.
- `text/html` mode gives no error signal on a DTD-bearing NF-e.
- Repo state read at 07:00–07:02: `src/modules/nfe/`, `src/app/`, `validation/` empty; `tests/unit/nfe.test.ts` absent; `next.config.ts` (sha256 `6f30124c0ec2e5c9227a9541ff5e77df898f8c4685b6eb750ca6b448f8dd3830`) defines no headers, so no CSP; `package.json` (sha256 `7763450bd2c2bc8024640a10d21d05206c3a2a6f1cc7b8387fed54107d7e08c0`) has no XML or DOM library; no `fetch(` in `src/`.
- `public/data/presets.json` (sha256 `3fafe4eb28c22536257db71fa4180d5c1c0f55cc0a45cd027ddb9f1da521756a`) contains no CNPJ/CPF/NCM/CFOP keys and no 11- or 14-digit runs. Engine input facts are `net_price_ex_tax_brl`, `operation_kind`, `regime`, `legacy_icms_or_iss_rate`, `legacy_ipi_rate`, `lc214_reduction_pct`, `selective_tax_category`.

## Measurements

See the tables in `validation/nfe-threat-model.md` sections 3.1–3.4. Timings come from a shared 8-core VM at load average 2.86; order of magnitude only.

## Conjectures and unverified items

- Firefox and Safari behaviour for every case above. Not tested.
- Moving parsed nodes into the live document, `XMLSerializer` → `innerHTML`, and `XSLTProcessor` were not tested; the document forbids them.
- NF-e field paths, the 990-item maximum, the access-key layout (issuer CNPJ at digits 7–20) and a 500 KB SEFAZ submission limit are from memory, not checked against the official schema or manual.
- The alphanumeric CNPJ format (effective July 2026) is from memory; the normative reference was not re-read.
- The suggested CSP was not tested against a Next.js build.
- The 1 MiB cap is a judgement from the measurements, not a derived number.

## Dead ends

- Classic XXE file disclosure is not reproducible in Chrome's `DOMParser`; it is the wrong headline risk for this design.
- A size cap as the sole DoS control: defeated by the 55 KB quadratic payload.
- Detecting malformed XML by checking the root element name: misses cases where the root survives.
- Evidence files could not be committed: only two paths are writable for this lane, so the harness is reproduced in the document's appendix instead.

## Integration risks

1. **nfe-parser lane:** the DTD rejection must run on the raw string before `parseFromString`, and the size check before `file.text()`. Proposed interface is in section 9 of the threat model; the implementation lane is authoritative on names.
2. **nfe-tests lane:** vitest's default Node environment has no `DOMParser` and no DOM library is installed. Tests need an injectable parser, a regex-only precheck path, or to run in Playwright. Do not add a dependency.
3. **Second-engine risk:** the production floor is five precomputed presets and there is no engine endpoint. If the NF-e module applies CBS/IBS rates to invoice values in TypeScript, it becomes a second tax engine with no Receita receipt. It should only show values as declared on the invoice and map to a preset or engine facts.
4. **No CSP exists.** Adding one needs `next.config.ts` or middleware, owned by the integrator.
5. **"Processed in your browser, never uploaded" copy** is unproven until a Playwright network-interception test passes on the production build (acceptance check 9).
6. **Access key and free-text fields** (`infCpl`, `xProd`, `xNome`) leak identifiers even when `<CNPJ>` is masked; the allowlist excludes them. A `\d{14}` masker would let alphanumeric CNPJs through.
7. **CSV export lane:** if any extracted string reaches the export, apply formula-injection escaping.
8. Hashes of shared files identify the versions read here; other lanes are editing concurrently.

## Changes made

- Wrote `validation/nfe-threat-model.md`.
- Wrote `swarm/wiki/security-xml-threatmodel.md`.
- Ran two headless Chrome sessions and two short-lived local `http.server` processes on ephemeral ports, with scratch files in `/tmp/nfe-tm/`. Nothing else in the repo was modified.
