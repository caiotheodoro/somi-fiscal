# performance-static-fallback

Lane kind: implementation. Date: 2026-11-30. No build, browser or deployment was measured; only static inspection, one Node arithmetic check and the new Python gate.

## Files written

- `validation/performance-plan.md` — tiers, budgets, verification procedure P0–P8, integrator recommendations, risks.
- `scripts/compliance/static_fallback_check.py` — stdlib-only, read-only gate (sha256 `b25f4efa6c2ca69de4e2b4458d0c196ecf2bbcd487a291eafc269413b9738328`). Optional `--build-dir`, `--url`, `--json`, `--strict`.
- `swarm/wiki/performance-static-fallback.md` — this report.

Nothing else in the repo was edited. A scratch copy under `/tmp/tmp.*` was used for the tamper test.

## Verified facts

Gate run on the live tree: 15 pass, 1 warn, 0 fail, exit 0 (exit 1 with `--strict`).

- Manifest hashes match disk for all five data artifacts:
  - `presets.json` `3fafe4eb…756a`, 99,306 B raw, 5,317 B gzip
  - `duel-replay.json` `ac18257d…6e3e`, 116,312 B, 13,384 B
  - `eval-scorecard.json` `ac719566…4ab`, 12,854 B, 2,073 B
  - `evidence.json` `87087283…0c64`, 3,529 B, 1,247 B
  - `scenario-vectors.json` `b6c820e9…e97`, 2,425 B, 487 B
  - `artifact-manifest.json` itself `a795efbf…cf7`, 1,660 B, 751 B
  - Total 236,086 B raw, 23,259 B gzip -9. Full hashes are in the plan, section 2.
- The three files in `engine/contabench_vendored/` match the manifest hashes.
- Manifest, `presets.json` and `evidence.json` pin `caiotheodoro/contabench@9a708df74f5916ffdaad70efc75fec8c1f17c503`; `contracts/release-contract.json` pins prefix `9a708df`.
- `presets.json`: 5 presets × years 2025–2033 = 45 rows, 118 proof nodes, all with `citation` and `rule_id`; all `*_brl` values are 2-decimal strings; all 2027+ rows carry `Alíquota estimada`; rate schedule label is `official_baseline_est`.
- `duel-replay.json`: 12 examples (10 T6, 2 T7), status `real_recorded_replay_runs_not_live`. `eval-scorecard.json`: 16 rows, splits `dev` and `val_cal` only, each with artifact path and sha256.
- `src/lib/data.ts` statically imports all five artifacts (lines 1–5). No `fetch`/XHR/WebSocket/`sendBeacon` and no third-party asset reference in the 19 files under `src/` at scan time.
- `next.config.ts` sets `output: "standalone"`.
- Tamper test on a copy (emptied proof DAG, 2033 row relabelled statutory, added `fetch`): 2 fail, 2 warn, exit 1.

## Defect found (not in my ownership)

`src/modules/scenario-lab/scenarioMath.ts:3` rounds with `Math.round(...)` (half-up). `scripts/export_static_data.py` `export_scenario_vectors()` uses `Decimal.quantize` with the default half-even. On `scenario-vector-4` (77.77 × 0.50 = 38.885) the artifact expects `withheld_brl = "38.88"` and the TS formula returns `38.89`. Reproduced in Node 22.12 by inlining the same formula over the five vectors: four agree, vector 4 differs on that one field. A differential unit test against `scenario-vectors.json` will fail until one side changes. Cash-timing arithmetic, not tax.

## Measurements

Only payload sizes (above). Budgets enforced by the script: each artifact ≤ 200 kB raw and ≤ 25 kB gzip, total ≤ 40 kB gzip. JS-chunk, TTFB, LCP, CLS and interaction budgets in the plan are proposals with no measurement.

## Conjectures (unverified)

- A `"use client"` module importing anything from `src/lib/data.ts` would pull all five JSON files into its chunk. Standard bundler behaviour; not confirmed because there is no build.
- `.next/standalone` omits `public/` and `.next/static` unless copied; Vercel does not need `output: "standalone"`. General Next.js knowledge, not tested here.
- All Layer-0 routes can be fully static. Depends on `src/app/`, which was empty at scan time.

## Dead ends

- No `.next` directory and no deployment URL, so `--build-dir` and `--url` paths of the script were never exercised against real input. They are untested code.
- `src/app/` and most module directories were empty at first scan, so the source checks say little about the final pages. Re-run after integration.

## Integration risks

- The manifest pins five files. `contracts/release-contract.json` mentions `public/data/proofs.json` and `arena*`; any such file is unpinned until the exporter lists it (script warns `manifest.unlisted`).
- `generated_at_utc` makes the manifest hash change on every export; hashes in the plan go stale on regeneration.
- The exporter reads contabench by absolute path, so artifacts must be committed; they cannot be rebuilt on a deployment builder.
- `scripts/compliance/` is the compliance lane's directory in the release contract. I added one file there under my mandate. `scripts/compliance/common.py` appeared from another lane during my work; I did not touch or depend on it.
- The source scan is a regex over `src/` only; the Playwright offline run (plan P2/P3) is the real proof of the floor.
