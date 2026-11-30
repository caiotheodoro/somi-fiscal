# compliance-gates

Lane: implementation. Ownership: `scripts/compliance/**`. Measured on the working tree at 2026-11-30 ~07:17 UTC, HEAD `09378c7`. The tree was being edited by other lanes during the run, so counts will drift.

## Outcome

Six read-only, stdlib-only gates plus a runner, a planted-defect self-test and a provenance generator. On the current tree the runner reports **0 errors, 92 warnings, 119 info** in dev mode (exit 0) and **13 errors** in `--release` mode (exit 1), all 13 from an unfinished `PROVENANCE.md`.

The directory already held a first implementation when this session started (files dated 07:01–07:10, no report, no tests). I audited it with planted defects, fixed five detection bugs, and added `test_gates.py` and `README.md`.

## Files

| File | sha256 |
|---|---|
| `scripts/compliance/run_all.py` | `0929273f60d2a970a3c9692a52f10ea41d53495eca71d977ef3af16a924ff935` |
| `scripts/compliance/common.py` | `c461b778d2eaf9aaf25c227b02446b82fbf02d238672fb8c5190f246d5b83caf` |
| `scripts/compliance/check_secrets.py` | `49b6483e1cef15ebc46e595a428ba36e4b9ef8623c1aab487796219cc6522f1a` |
| `scripts/compliance/check_private_marks.py` | `a39bb2ac87bd56f8c688709a8b491bdb7aa5126dec6eb5e821116b114a59531c` |
| `scripts/compliance/check_forbidden_claims.py` | `64f6b6aac87d81db625e690aa2e277d3c893622d7a3968bd069b7b74f46f33f8` |
| `scripts/compliance/check_numbers.py` | `62feb629f0fb177e7d873ee4847543fafbeb935bfd452b3d415bf4406ae919ad` |
| `scripts/compliance/check_single_engine.py` | `2fde6654b24f724364cc642efb23e47ff2b223caf15ce64d3f758454d79f9871` |
| `scripts/compliance/check_provenance.py` | `2fac644578ed51d8fdb880446b5263e94c6701d3a68130d8d32dcd457da82299` |
| `scripts/compliance/gen_provenance.py` | `6d83482f6a4a0329b7595833922a75dc89532ddf26c8c6f1bc0a838fd6c58d8b` |
| `scripts/compliance/test_gates.py` | `0bcc44ea7184463a92b096724e2daad81fddd28d1a21c932a56446729c7ae52d` |
| `scripts/compliance/config.json` | `e42f031210ec73c46ecd3ebf166d3a2985ec789ebc1cb2bef8c18cdf379224d9` |
| `scripts/compliance/allowlist.json` (0 entries) | `34d52daced9bf28e496201fc7bd972744452398ed1179433ec99edb2c67496ed` |
| `scripts/compliance/README.md` | `dfde6413c10f98a980f941a35a4ad798aa8e161d1f697456c290fa28fa965a0e` |

Runner digest over gate sources and config (`gate_source_sha256`): `0513ba4a1dda87b06b2b3340330f8e9898f9dafb091cc9b9dfaf0b841123c2c2`. It includes `static_fallback_check.py` (`b25f4efa…`, owned by the performance-static-fallback lane), so it changes if that lane edits its file.

## Commands

```bash
python3 scripts/compliance/run_all.py [--release] [--strict] [--upstream ../contabench] [--json --out FILE]
python3 scripts/compliance/test_gates.py
python3 scripts/compliance/gen_provenance.py      # stdout; integrator pastes into PROVENANCE.md
```

Exit 0 pass, 1 failure, 2 gate crash.

## Measurements (this session)

| Gate | error | warning | info | Scope |
|---|---|---|---|---|
| secrets | 0 | 0 | 0 | 187 text files |
| private-marks | 0 | 19 | 8 | 174 files; 28 CNPJs seen, 28 in the `99.` block with valid check digits |
| forbidden-claims | 0 | 12 | 92 | 173 files |
| numbers | 0 | 46 | 16 | 81 copy files, 420 tokens: 353 traced, 16 cited, 46 untraced; universe 510 values from 6 JSON files |
| single-engine | 0 | 0 | 2 | 68 code files, 10 engine rate values from `presets.json` |
| provenance | 0 | 15 | 1 | 5 artifacts and 3 vendored files rehashed; 21 upstream checks against `contabench@9a708df` |

- `--release`: 13 errors, exit 1. `--strict`: exit 1.
- `test_gates.py`: 24 tests, all pass, about 1.2 s.

## Verified facts

- All five `public/data` artifacts match `public/data/artifact-manifest.json` (rehash): `duel-replay.json` `ac18257d…6e3e`, `eval-scorecard.json` `ac719566…54ab`, `evidence.json` `87087283…0c64`, `presets.json` `3fafe4eb…756a`, `scenario-vectors.json` `b6c820e9…1e97`.
- The three vendored engine files match their recorded hashes and equal `git show 9a708df74f5916ffdaad70efc75fec8c1f17c503:<source>` in `/home/ubuntu/repos/contabench`: `schema.py` `5ab394d0…05e7`, `rules/registry.py` `1f5bc005…d1ec`, `rules/transition.py` `bd5fdb93…aba0`.
- No rule fires at error level on the real tree. The same rules do fire on planted defects (see `test_gates.py`): 7 secret rules, 3 private-mark rules, 6 claim rules across 22 bad sentences, untraced metric, rate literal, tampered artifact, tampered vendored file, unlisted artifact, missing LICENSE.
- `gen_provenance.py` output, appended to a copy of `PROVENANCE.md` with the placeholder lines removed, clears every `PROVENANCE.md` error in release mode (`test_generated_section_closes_the_document_gaps`).
- Secret values are never echoed: excerpts are a 4-character prefix plus length. The self-test assembles its fixtures at run time, so the test file holds no credential-shaped literal and the secrets gate stays clean on it.

## Fixes made to the pre-existing gates

1. `check_forbidden_claims.py`: split-payment rule missed "obrigatório em 2027" and "starts in 2027 for everyone". Added year-anchored and "for everyone / para todos" patterns.
2. `check_forbidden_claims.py`: interception rule missed "vai reter / reterá". Added.
3. `check_forbidden_claims.py`: per-invoice rule missed "sobre/de cada nota". Added.
4. `check_single_engine.py`: `TAX_ID` required a character before the tax word, so `base * ibsRate` was never flagged. Prefix is now optional. Slash-joined labels in JSX text ("CBS/IBS/IS", "PIS/Cofins.") are excluded so the fix adds no finding on the real tree.
5. `check_numbers.py`: JSX text containing any parenthesis was skipped entirely. It is now scanned unless it looks like a call.

Real-tree totals before and after: 93 → 92 warnings (the drop is `package.json` gaining a `license` field from another lane), 118 → 119 info.

## Open findings for other lanes (warnings, not blockers in dev mode)

- `PROVENANCE.md`: no engine commit, no RFB calculator reference or pinned commit `f1eebd7c…`, no artifact list, no vendored-file inventory; lines 3 and 23 are placeholder wording. These are the 13 release-mode errors.
- `README.md`: never mentions the licence.
- `engine/VENDORED_PROVENANCE.json`: `contabench@9a708df` has no LICENSE file, so the terms under which `engine/contabench_vendored` is redistributed are stated nowhere. Needs an owner decision.
- `src/modules/duel/copy.ts:43`: "Igual ao motor, centavo a centavo" — per-example comparison wording; confirm it cannot read as blanket verification.
- `src/modules/duel/copy.ts:13` and `submission/submission-draft.md:169`: "ao vivo" / "live duel". Line 13 is a negation the sentence splitter did not catch (false positive); the submission line is a checklist item.
- `src/modules/time-machine/money.ts:57`: a code comment uses the CBS reference rate as a formatting example.
- `docs/video/script-b.md` and `script-c.md`: derived figures (sums and differences such as 34.381,51 and 13.102,20, word counts) that match no artifact value. 46 untraced numbers in total, all under `docs/` or `submission/`.
- Machine paths (`/home/ubuntu`) in `validation/evidence-audit.md` (7 lines), `validation/*.md`, `docs/video/script-c.md:55`, `scripts/export_static_data.py:20`.
- Synthetic CPF and `.example` e-mails in `src/modules/nfe/fixtures/` and its test: 7 warnings, expected for fixtures; candidates for allowlist entries by the NF-e lane.

## Limits (not hidden)

- Claims gate is lexical. A paraphrase with no pattern passes. It is not a legal review.
- Numbers gate traces by value. In a probe, a handwritten "R$ 12.345,67" passed because `scenario-vectors.json` holds that value, and "412 ms" passed by rounding an unrelated scorecard field to 0 decimals.
- Single-engine gate cannot see tax arithmetic written with neutral identifiers and computed rates.
- Gates walk the working tree, not `git ls-files`.

## Dead ends

- Tightening integer tracing by unit (ms vs bps vs R$) to stop coincidental matches: needs per-field unit metadata the artifacts do not carry. Left as a documented limit.
- Wiring the gates into `npm run validate`: `package.json` is outside this lane.

## Conjectures (unverified)

- The pre-existing gate files were written by an earlier attempt at this same lane. I found no record either way.
- Upstream licence terms for the vendored engine: I only verified that no LICENSE file exists at the pinned commit, not what the owner intends.

## Integration risks

- The orchestrator committed mid-session (`be3fe99`). The commit holds an intermediate state of this directory. Uncommitted now: `README.md`, `test_gates.py`, and one-line fixes in `check_numbers.py` and `check_single_engine.py`.
- The gates are not in CI or `npm run validate`. Suggested hook: `python3 scripts/compliance/test_gates.py && python3 scripts/compliance/run_all.py --release --upstream ../contabench` at freeze.
- Running the gates writes `scripts/compliance/__pycache__/` unless `PYTHONDONTWRITEBYTECODE=1` is set; `.gitignore` covers it.
- Release mode will stay red until `PROVENANCE.md` is completed.
