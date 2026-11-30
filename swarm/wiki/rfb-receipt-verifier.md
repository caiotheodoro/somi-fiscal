# rfb-receipt-verifier

Lane: research. Output: `validation/rfb-receipt-review.md` (full evidence, hashes, repeat instructions). No other repo file touched; nothing written in contabench.

**Headline:** the committed RFB receipt reproduces exactly from a fresh build of the pinned Receita calculator, but all 45 rows of `public/data/presets.json` are labelled "Conferido com Receita", and the export and 2025 rows are outside what the receipt covers.

## Verified facts

- Receipt `contabench/data/manifests/rfb_diff_fuzz_receipt.json` sha256 `03c97650333e5f53286f9cb25f922376cdd321af258a8bae17ec7aef55b50adc`; matches `public/data/evidence.json` `.rfb_receipt.sha256`.
- `engine_sha256` `7ebabc4a…8993b` recomputed from contabench `9a708df` sources; `rfb_commit_sha` `f1eebd7c…52c4` equals `rfb_repos_manifest.json` and exists upstream (release 1.7.2 merge, MIT).
- Fresh build of the pin gives DB `V0073` / `2026-11-09 00:00:00`, 651 table pairs, 15 profile pairs.
- Live re-run (10,000 vectors, seed 11) matches the committed receipt on every field except `regular_url`, including `vector_stream_sha256` `87768898…01c8`, 9,897 compared, 103 rejected, 0 discrepancies, negative control 11 of 986.
- `engine/contabench_vendored/schema.py` and `rules/transition.py` are byte-identical to the fingerprinted upstream files.
- CBS/IBS/IS highlighted values in `transition.py` (lines 237–260) do not depend on legacy rate, regime or `operation_kind`.

## Measurements (mine, exploratory, not in the receipt)

- RFB item states among compared: 8,672 `CALCULO_SIMULADO` (2027+, rates supplied by us), 1,225 `CALCULADO` (2026).
- 3,471 of 9,897 compared vectors have zero CBS/IBS/IS (100% reductions); 6,426 non-zero.
- Rejections: 14 distinct table pairs; `REG-011` 69 (NCM not linked to `cClassTrib`), `REG-013` 34 (IS data required for NCM 8802.x).
- Date/place probe: 947 items × 4 variants (1 Jan, 31 Dec, RJ, AM), 0 differences.
- Somi presets vs live RFB via goods-NCM proxy items: 32 of 32 rows match for four presets, 2026–2033. Export preset not comparable.

## Conjectures

- `REG-011` rejections come from the fuzzer picking the first 8-digit NCM under a prefix that RFB's table excludes. Consistent with the error text; I did not trace RFB's validation code.
- The one-vector gap between my offline negative-control count (12 of 1,000 sent) and the live count (11 of 986 compared) is a rejected table vector. Not checked.

## Dead ends

- `pytest` is absent from contabench's `.venv`; the receipt tests were called as plain functions instead.
- Applying RFB's Flyway SQL with plain `sqlite3.executescript` fails on 11 migrations (deferred foreign keys); wrapping each migration in a transaction works and gives the same `V0073` / 651.
- Jar and DB byte hashes cannot be compared with the original run: the receipt records neither, and `rfb_sqlite_manifest.json` says `found: false`.

## Integration risks

1. `scripts/export_static_data.py` stamps "Conferido com Receita" on every preset row. Unsupported for `exportacao` (9 rows) and for 2025 rows (5); arithmetic-only for `servico-tecnologia`. Owner of the export script / presets should narrow it.
2. `evidence.json` omits the 103 rejections and the `620001` exclusion, and rewrites `not_covered` (drops "art. 348 cash waiver"). Any UI that prints "10,000 vectors" should print 9,897 compared and 103 rejected.
3. Receipt covers arithmetic given inputs. From 2027 the rates are ours; UI copy must not present them as confirmed by Receita.
4. Upstream RFB has moved (`main` `0d4b073`, a 1.7.3 release branch). Agreement with newer code is unverified.
5. Receipt has no timestamp, signature, jar hash or DB hash; fingerprint omits `rules/registry.py`.

## Leftovers on the shared VM

- Scratch directory `/tmp/rfb-receipt-verifier/` (274 MB with the Maven cache), some files root-owned from Docker.
- Docker images `maven:3.9-eclipse-temurin-25` and `eclipse-temurin:25-jdk` were pulled.
- Container `rfbrv-regular` on `127.0.0.1:18731` was started with `timeout 1500` and `--rm`; it exits and removes itself about 25 minutes after 07:04 UTC. I did not stop it.
