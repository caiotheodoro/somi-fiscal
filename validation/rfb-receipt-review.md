# RFB differential-fuzz receipt — independent review

Lane `rfb-receipt-verifier`, reviewed 2026-11-30 (VM clock, UTC).
Subject: `contabench/data/manifests/rfb_diff_fuzz_receipt.json` at contabench commit `9a708df74f5916ffdaad70efc75fec8c1f17c503` (tree clean for `src/`, `data/`, `tests/`).

## Verdict

The receipt is genuine and reproducible. I rebuilt Receita Federal's calculator from the pinned commit and re-ran the 10,000-vector live fuzz; every receipt field came back identical, including `vector_stream_sha256`. The only difference is `regular_url`, because I used port 18731.

What it proves is narrow: **centavo-exact agreement on CBS/IBS/IS arithmetic and rounding for single goods items, given a base, a classification and (from 2027) rates supplied by us.** It does not validate future rates, classification at large, legacy taxes, credits, export immunity or cash payable.

One product issue follows from that: `public/data/presets.json` labels all 45 rows `"Conferido com Receita"`, including the export preset and the 2025 rows, which the receipt does not cover (see "Integration risks").

## Artifact hashes (SHA-256, all recomputed here)

| Artifact | SHA-256 |
|---|---|
| `contabench/data/manifests/rfb_diff_fuzz_receipt.json` (3,930 bytes) | `03c97650333e5f53286f9cb25f922376cdd321af258a8bae17ec7aef55b50adc` |
| `contabench/data/manifests/rfb_repos_manifest.json` | `ba873c3197f01c58b186a28a24ce014083ed9e0bff013ad4be9327f8d2be7c58` |
| `contabench/data/manifests/rfb_sqlite_manifest.json` | `fdba2490a0f7fb039a8d5deded12694dcfd6afefd78b1f627027494a0f0b66a1` |
| `engine_sha256` (recomputed with `engine_fingerprint()`) | `7ebabc4aef2cb7823206efe7bbe5a9826036347ceeec841884290008bcc8993b` |
| `src/contabench/schema.py` | `5ab394d0354a6927c5d3401ebbe6fbf029acb00d9212ccea64c2de4f5af305e7` |
| `src/contabench/rules/transition.py` | `bd5fdb93aeaa8925d2014884ed7e424ac5eb988ee950a07684b73cfa9579aba0` |
| `src/contabench/rules/tables.py` | `dd7107d3acdceff78726f5c199cbd8cebbc109234d67e55e2ed3a5f8759d2a41` |
| `src/contabench/validators/rfb_diff_fuzz.py` | `2b8d5adbfd0836150ac4fa0235d262f8f790f718e968366df299166efa897893` |
| `src/contabench/rules/registry.py` (not in the fingerprint) | `1f5bc00597b33592cdf9444106443474e76d61acd33cb05136cf2d40e247d1ec` |
| `vector_stream_sha256` (committed and reproduced live) | `877688988182013ceacd3d4bbed4fab0f2d2145db0a8be355e7058d55e2101c8` |
| `somi-fiscal/public/data/evidence.json` | `870872834a241eb9966548ef4688920a158609f7c8b7e3f4d44b24318a1b0c64` |
| `somi-fiscal/public/data/presets.json` | `3fafe4eb28c22536257db71fa4180d5c1c0f55cc0a45cd027ddb9f1da521756a` |
| My rebuilt `api-regime-geral.jar` (scratch, not committed anywhere) | `22af1b17c9074d4c727b110ce78a06dbd89644482304609ac4e39a5f699383ec` |
| My rebuilt `calculadora-pro.db` via RFB Flyway (scratch) | `ec5984ed4229f685ed7889e863b81047a32b36894393ea8fde92edae998a8eb0` |
| My reproduced receipt `/tmp/rfb-receipt-verifier/reproduced_receipt.json` | `bb920b978ae7af82d2ba7d6043061f9e92680aa13b9d3f40021d3d0a4d56e663` |

The jar and DB hashes are from my build only. The committed receipt records neither, so they cannot be compared with the original run.

## What I reproduced

1. **Engine binding.** `engine_fingerprint()` (`rfb_diff_fuzz.py` lines 166–185) returns the receipt's `engine_sha256`. The receipt's `rfb_commit_sha` equals the pin in `rfb_repos_manifest.json`.
2. **Receipt guard.** The four functions in `contabench/tests/test_rfb_receipt.py` pass when called directly. `pytest` is not installed in contabench's `.venv`, so I did not run them through pytest.
3. **Pinned upstream.** `f1eebd7ce3157423b1a6aaca7dc1d6c3395452c4` fetches from `github.com/ReceitaFederal/calculadora-rtc-regime-regular`. It is "Merge pull request #16 … release/calculadora-rtc-regime-regular_1_7_2", dated 2026-11-19, MIT, `pom.xml` version 1.7.2, Java 25. Its latest migration is `flyway/sql/manutencao/V0073__nova_tabela_cclasstrib_30_10_2026.sql`.
4. **DB version and table stratum.** Building the DB gives `VERSAO_BASE_DADO` = `V0073` / `2026-11-09 00:00:00`, and `_table_stratum_pairs()` returns 651 pairs. `_profile_stratum_pairs()` returns 15 (16 profiles in `NCM_CLIFF_TABLE` minus `620001`).
5. **Full live re-run.** Same procedure as `scripts/run_rfb_regular.sh`, but in `/tmp`, on `127.0.0.1:18731`, with `run_diff_fuzz(mode="live", n=10000, seed=11)`. Result: 21 of 22 top-level keys identical to the committed receipt (10,000 sent, 9,897 compared, 5,000 profile / 4,897 table, 103 rejected, 0 discrepancies, negative control 11 of 986, same rejected samples in the same order, same stream hash).
6. **Offline mode.** `diff-fuzz --mode offline --n 1000 --seed 11` passes with 0 discrepancies. This is a self-consistency check, not agreement with RFB.
7. **Independent arithmetic.** A 12-line re-derivation of the ADR003 policy (half-even, published `vIS` feeds `vBC`, effective rate rounded to 4 places, IBS per entity) matches the engine on all 10,000 regenerated vectors. This is my check, not RFB's.

## What the receipt proves

For seed 11 at the pinned commit, on 9,897 single-item goods documents, contabench's `evaluate_transition` and RFB's `POST /api/calculadora/observabilidade/regime-geral` return the same `vBC`, `vIS`, `vCBS`, `vIBS` and `pRedAliq`, compared as exact decimals.

- Years 2026–2033, between 1,192 and 1,293 compared vectors per year.
- Bases from R$ 4.60 to R$ 499,810.52, with 30% round values and 20% values ending in 5 centavos to provoke rounding ties.
- Two rate schedules, split 5,054 / 4,946 (`mf_nota_tecnica_est_26_5`, `cf_senate_28_0`).
- 1,138 vectors carry Imposto Seletivo, so "IS enters the CBS/IBS base" is exercised.
- The fuzzer can see a wrong engine: switching our rounding to half-up produces 11 discrepancies in 986 compared vectors.

## What it does not prove

| Gap | Evidence |
|---|---|
| **Rates from 2027 on.** We send them to RFB as `aliquotasNominais`; RFB only multiplies. | 8,770 of 10,000 vectors carry our rates. RFB marks 8,672 of the 9,897 compared items `CALCULO_SIMULADO` and only 1,225 `CALCULADO` (all 2026). |
| **Imposto Seletivo rates.** Also sent by us as `adValorem`. | `rfb_diff_fuzz.py` lines 337–340. `mineral_extraction` is never exercised. |
| **The tax base.** `baseCalculo` is an input. Whether net price is the legally correct base is not tested. | `rfb_diff_fuzz.py` lines 318–327. |
| **Classification.** Only 15 hand-encoded NCM profiles, using 5 distinct `cClassTrib` codes, test our own NCM → CST/`cClassTrib` mapping. | The 651 table pairs take classification and reduction from RFB's DB, so `pRedAliq` there is RFB compared with RFB. |
| **Reduction levels other than 0%, 60%, 100%.** The 30% reduction is never sent. | Regenerated mix: profile 0% 2,666, 60% 1,010, 100% 1,324; table 60% 2,833, 100% 2,167. |
| **Arithmetic content of about a third of the vectors.** They are 100% reductions, where CBS and IBS are zero. | 3,471 of 9,897 compared vectors have zero CBS, IBS and IS; 6,426 have a non-zero tax. |
| **Services.** No NBS item is sent; every item is goods with an NCM. | `_build_vector`, lines 296–315. |
| **Export immunity, credits, cash payable, art. 348 waiver, invoice totals, legacy ICMS/ISS/PIS/COFINS/IPI, Simples DAS, ISS situs.** | Receipt `not_covered`; fuzz always sends `legacy_icms_or_iss_rate` 0.00, `lucro_real`, no export. |
| **Fuel `cClassTrib 620001`.** RFB answers `NAO_IMPLEMENTADO`. | Receipt `excluded_not_implemented_by_rfb`. |
| **Multi-item documents, quantities other than 1, ad rem IS, deferral/suspension/monophasic CSTs.** | Not generated. |
| **Dates and places.** Only 15 June, São Paulo. | A side probe (below) found no sensitivity, but that is outside the receipt. |
| **Newer RFB code.** The pin is not upstream head. | `main` is at `0d4b073da96db8d015e50736d1552bbc7623224e` and a `release/…_1_7_3` branch exists. Agreement with those is unverified. |
| **Legal force of the rounding mode.** RFB's `ArredondamentoUtils.java` sets `HALF_EVEN` and is headed "Versão de Homologação/Testes". | contabench `DECISIONS.md` D004 records it as an RFB project convention. |

The 103 rejections are 14 distinct table-stratum pairs, all rejected by RFB as invalid input rather than disagreements:

- `REG-011` (69 vectors, 10 pairs): "NCM não vinculada à Classificação Tributária". The fuzzer expands an NCM prefix to the first 8-digit code, which RFB does not always accept.
- `REG-013` (34 vectors, 4 pairs, NCM 8802.11.00 and 8802.60.00, 2027 onward): RFB requires Imposto Seletivo data for these NCMs and the table stratum sends none.

## Weaknesses in the receipt itself

1. **No timestamp, no signature, no jar or DB hash.** `DECISIONS.md` D002 calls it "signed"; it is not. `rfb_sqlite_manifest.json` says `"found": false` with 0 databases, so the DB is pinned only by commit and the `V0073` label.
2. **The fingerprint omits `rules/registry.py`,** which `transition.py` imports. Today it supplies citations only, so the arithmetic is unaffected, but a change there would not invalidate the receipt.
3. **`tests/test_rfb_receipt.py` checks thresholds, not internal consistency.** It cannot detect a hand-edited receipt. My live re-run closes that for the current state.
4. **`rfb_commit_sha` is `git rev-parse HEAD` of the clone.** It does not check that the working tree was clean or that the jar was built from it.
5. **The negative control is one mutation with about 1.1% sensitivity.** In my offline analogue 12 of the first 1,000 vectors change under half-up, through `vIBS` (8), `vIS` (4) and `vBC` (4); `vCBS` never changes. A rounding bug limited to CBS could need many more vectors to show.
6. **`rfb_rejected_samples` holds 10 entries but only 6 distinct pairs.**

## Side measurements (mine, not part of the receipt)

- **Date and place probe.** 947 compared items re-sent with 1 January, 31 December, RJ/3304557 and AM/1302603: 0 responses differed from the 15 June / São Paulo response in each of the four runs.
- **Somi presets against live RFB.** For four presets (`industria-moveis`, `bebida-acucarada`, `servico-tecnologia`, `cesta-reducao`), years 2026–2033, I sent a goods item with the same base, reduction and IS category: 32 of 32 rows match `cbs_highlighted_brl`, `ibs_highlighted_brl` and `is_highlighted_brl`. The service preset was checked through a goods NCM proxy, so this confirms arithmetic, not service classification.
- **Export preset.** Not comparable. The engine returns zero CBS/IBS through its export-immunity branch; a taxable proxy item at RFB returns tax (R$ 1,080.00 CBS and R$ 120.00 IBS in 2026). The receipt never exercises `is_export`.

## Integration risks for Somi Fiscal

1. **Over-broad "Conferido com Receita" label.** `scripts/export_static_data.py` (around line 65) stamps `cbs_ibs_is_arithmetic: "Conferido com Receita"` on all 45 preset rows. That is not supported for the 9 `exportacao` rows (immunity is not in the receipt) nor for the five 2025 rows (no CBS/IBS exists to compare). For `servico-tecnologia` it holds only as arithmetic.
2. **`evidence.json` is accurate but incomplete.** Every copied field equals the receipt and its `sha256` matches. It drops `rfb_rejected` (103), `excluded_not_implemented_by_rfb`, `engine_sha256` and `vector_stream_sha256`. Its `not_covered` list is rewritten: it omits "art. 348 cash waiver" and adds "post-2026 reference-rate correctness" (which is true, but is not the receipt's text).
3. **The fingerprint cannot be recomputed inside somi-fiscal.** `engine/contabench_vendored/` has `schema.py`, `rules/transition.py` and `rules/registry.py`, byte-identical to upstream, but not `rules/tables.py` or the validator. The link to the receipt is by upstream commit only.
4. **Wording.** Safe: "CBS/IBS/IS arithmetic matched Receita Federal's open-source calculator (commit `f1eebd7`, DB `V0073`) on 9,897 of 10,000 seeded vectors, 0 discrepancies; 103 were rejected by the calculator as invalid input." Unsafe: "validated by Receita", "rates confirmed", "every centavo verified", or any claim extending to legacy taxes, credits, exports or services classification.

## How to repeat this

Scratch directory `/tmp/rfb-receipt-verifier/` (not in any repo): `rr/` (RFB clone at the pin, built jar and DB), `regen.py`, `probe.py`, `presets_probe.py`, `vectors_seed11.json`, `reproduced_receipt.json`, `build.log`.

```bash
git init rr && cd rr && git remote add origin https://github.com/ReceitaFederal/calculadora-rtc-regime-regular.git
git fetch --depth 1 origin f1eebd7ce3157423b1a6aaca7dc1d6c3395452c4 && git checkout FETCH_HEAD && mkdir -p calculadora/db
docker run --rm --cpus 2 -m 3g -v "$PWD":/w -w /w maven:3.9-eclipse-temurin-25 bash -c \
  'mvn -q flyway:migrate -Dflyway.configFiles=./flyway/flyway-pro.conf --batch-mode && mvn -q clean package -DskipTests --batch-mode'
docker run -d --rm --cpus 2 -m 2g -p 127.0.0.1:18731:8080 -v "$PWD":/w -w /w eclipse-temurin:25-jdk \
  java -Dspring.profiles.active=offline -jar target/api-regime-geral.jar
# in contabench, with PYTHONPATH=src:
# run_diff_fuzz(mode="live", n=10000, seed=11, regular_url="http://127.0.0.1:18731",
#               db_path=Path(".../rr/calculadora/db/calculadora-pro.db"))
```

The build took about 3 minutes and the 10,000-vector run about 17 seconds.
