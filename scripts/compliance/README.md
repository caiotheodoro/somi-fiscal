# Compliance gates

Read-only, Python-stdlib checks for the release boundaries in `PROVENANCE.md` and
`contracts/release-contract.json`. They compute no tax and modify no file.

```bash
python3 scripts/compliance/run_all.py                       # dev: errors fail
python3 scripts/compliance/run_all.py --release             # freeze: PROVENANCE.md gaps are errors
python3 scripts/compliance/run_all.py --strict              # warnings fail too
python3 scripts/compliance/run_all.py --upstream ../contabench --json --out /tmp/compliance.json
python3 scripts/compliance/test_gates.py                    # planted-defect self-test
python3 scripts/compliance/gen_provenance.py                # evidence section for PROVENANCE.md (stdout)
```

Exit codes: `0` pass, `1` gate failure, `2` a gate crashed (never a pass).

| Gate | File | Blocks on (error) |
|---|---|---|
| `secrets` | `check_secrets.py` | provider-shaped tokens, private-key blocks, credentialed URLs, high-entropy keyword assignments, bearer literals, `.env*` files other than `.env.example` |
| `private-marks` | `check_private_marks.py` | marks listed in `config.json`, CNPJs outside the synthetic `99.` block, held-out benchmark splits in `public/` |
| `forbidden-claims` | `check_forbidden_claims.py` | split-payment countdown or universal date, interception as fact, 75% penalty per invoice, reference rate stated without a hedge, "every centavo" outside the receipt scope, Receita endorsement |
| `numbers` | `check_numbers.py` | metric-shaped number in product copy that matches no artifact value and has no legal citation |
| `single-engine` | `check_single_engine.py` | an engine rate typed as a literal next to a tax-named identifier outside the vendored engine |
| `provenance` | `check_provenance.py` | missing LICENSE, artifact or vendored-file hash mismatch, unlisted artifact, engine identity disagreement, upstream hash mismatch (`--upstream`) |

Each gate also runs alone (`python3 scripts/compliance/check_numbers.py --json`).

## Severity and location

`error` blocks. `warning` blocks only with `--strict`. `info` records policy
mentions and suppressed findings.

The claims and numbers gates cap severity by where the text lives (`config.json`):
files under `discussion_roots` (`swarm/`) are capped at info, files under
`policy_doc_roots` (`docs/`, `tests/`, `validation/`, ...) at warning, and
everything else — `src/`, `README.md`, `submission/` — is product copy at full
severity.

## Suppressing a finding

Put `compliance-allow: <rule-id> <reason>` on the same or the preceding line, or
add an entry with a `reason` to `allowlist.json`. Suppressed findings stay in the
report at info level with `suppressed_by` set. The allowlist ships empty.

## Limits

- The claims gate is a lexical tripwire over known-bad sentence shapes in
  Portuguese and English. It is not a legal review, and a paraphrase it has no
  pattern for passes.
- The numbers gate traces by value. A handwritten number that happens to equal
  any artifact value (or one rounded to the printed precision) passes.
- The single-engine gate sees rate literals and `*`/`/` on tax-named
  identifiers. Tax arithmetic written with neutral names and computed rates is
  not detected.
- Gates walk the working tree, not `git ls-files`, and skip `node_modules`,
  `.next`, `out` and binary files.
- `static_fallback_check.py` in this directory belongs to the
  performance-static-fallback lane and is not part of `run_all.py`.
