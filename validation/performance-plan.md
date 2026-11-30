# Performance and static-fallback verification plan

Lane: `performance-static-fallback`. Written 2026-11-30 against the working tree at that time (nothing committed yet; `git status` shows the product tree as untracked).

**Status: a plan plus one runnable static gate. No build, browser or deployment was measured in this lane.** Every latency and Web-Vitals number below is a *budget*, not a result. Result columns stay empty until a run writes a committed file under `validation/`.

## 1. What "static-first" means here

`contabench` is the only tax engine. `scripts/export_static_data.py` runs it at build time and writes six JSON files into `public/data/`. The browser renders those rows and never recomputes statutory tax. The static floor is therefore the product, and anything live (serverless oracle, live model duel, NF-e upload) is an optional layer that must degrade to it.

| Tier | Needs | Serves | If it fails |
|---|---|---|---|
| F0 static floor | HTML + JS + the JSON bundled through `src/lib/data.ts` | Preset simulator 2025–2033, proof and citation panel, coverage labels, recorded duel replay, scorecard, RFB receipt card, CSV export | Nothing below it; this tier must not make a runtime request for data |
| F1 same-origin static files | `GET /data/*.json` | Artifact download and hash verification by a judge | UI still works from F0; the download link shows an error |
| L1 optional live features | Serverless function, API key or upload parsing | Custom oracle input, live model call, NF-e | Feature is hidden or replaced by the F0 view with a visible "ao vivo indisponível — mostrando replay gravado" notice. It never shows a number that did not come from an artifact or from contabench |

Rules for L1 code, which the gate and the e2e tests enforce:

1. Every `fetch` has an `AbortController` timeout (proposed 4 s) and a fallback branch that renders the F0 view.
2. A fallback never invents latency, error or accuracy numbers. A live call that fails shows the recorded replay, labelled as recorded.
3. No tax arithmetic in TypeScript for the fallback path. If a custom input cannot reach the engine, the UI says so and offers the nearest preset.
4. No third-party origin on the critical path (fonts, CDN scripts, analytics).

## 2. Verified state of the floor (2026-11-30)

Produced by `python3 scripts/compliance/static_fallback_check.py` (sha256 `b25f4efa6c2ca69de4e2b4458d0c196ecf2bbcd487a291eafc269413b9738328`): 15 pass, 1 warn, 0 fail.

| Artifact | sha256 | Raw B | gzip -9 B |
|---|---|---:|---:|
| `public/data/presets.json` | `3fafe4eb28c22536257db71fa4180d5c1c0f55cc0a45cd027ddb9f1da521756a` | 99,306 | 5,317 |
| `public/data/duel-replay.json` | `ac18257dc5fdc98dbbb5a19bbb0fd7ad271ded6770708f2dd7d1f3fd922a6e3e` | 116,312 | 13,384 |
| `public/data/eval-scorecard.json` | `ac719566263bd12015f6cd75be674462c59bee22833a5b52b8214e56b83a54ab` | 12,854 | 2,073 |
| `public/data/evidence.json` | `870872834a241eb9966548ef4688920a158609f7c8b7e3f4d44b24318a1b0c64` | 3,529 | 1,247 |
| `public/data/scenario-vectors.json` | `b6c820e9139fbc1dd11ef99b229cea90e837e43ad64ec9e6cb5209658cf71e97` | 2,425 | 487 |
| `public/data/artifact-manifest.json` | `a795efbfe713e55187ddd8cb77b7c549792b02170eb05c89a2b8fe365b5ebcf7` | 1,660 | 751 |
| **Total** | | **236,086** | **23,259** |

- All five data artifacts match the hashes in `artifact-manifest.json`.
- The three vendored engine files under `engine/contabench_vendored/` match the manifest hashes.
- Manifest, `presets.json` and `evidence.json` all pin `caiotheodoro/contabench@9a708df74f5916ffdaad70efc75fec8c1f17c503`, which matches the `9a708df` prefix in `contracts/release-contract.json`.
- `presets.json` has 5 presets × 9 years (2025–2033) = 45 rows and 118 proof nodes. Every node has a `citation` and a `rule_id`, every `*_brl` value is a 2-decimal string, and every 2027+ row is labelled `Alíquota estimada`.
- `duel-replay.json` has 12 recorded examples with status `real_recorded_replay_runs_not_live`. `eval-scorecard.json` has 16 rows, each with an artifact path and sha256, status `pilot_dev_val_only_not_test_frozen`.
- `src/lib/data.ts` imports all five artifacts statically. No `fetch`, XHR, WebSocket or `sendBeacon` call and no third-party asset reference existed in the 19 files under `src/` at scan time. `src/app/` was empty then, so this says nothing yet about the pages.

**Open warning:** `scenario-vector-4` expects `withheld_brl = 38.88` (Python `Decimal.quantize`, half-even, on exactly 38.885). `src/modules/scenario-lab/scenarioMath.ts` rounds with `Math.round`, which gives `38.89`; I confirmed this by running the same formula in Node 22.12 against the five vectors (four agree, vector 4 differs on `withheld_brl`). A differential unit test against `scenario-vectors.json` will fail until either the TS rounding or the exporter's rounding mode changes. This is cash-timing arithmetic, not tax, but it is a visible centavo disagreement. Owner: `scenario` lane and the engine/export owner.

## 3. Budgets

Payload budgets are enforced by the script today. The rest are proposed targets with no measurement behind them.

| Metric | Budget | Enforced by | Measured |
|---|---|---|---|
| Each `public/data/*.json`, raw | ≤ 200 kB | script, `budget.static_payload` | max 116,312 B |
| Each `public/data/*.json`, gzip | ≤ 25 kB | script | max 13,384 B |
| All `public/data/*.json`, gzip | ≤ 40 kB | script | 23,259 B |
| Any client JS chunk, gzip | ≤ 170 kB | script `--build-dir .next` | not measured (no build) |
| All client JS chunks, gzip | ≤ 450 kB | script `--build-dir .next` | not measured |
| TTFB, first request after idle | ≤ 3,000 ms | script `--url` | not measured (no deployment) |
| TTFB, warm p50 of 5 | ≤ 800 ms | script `--url` | not measured |
| LCP, mobile emulation, throttled | ≤ 2.5 s | Lighthouse or Playwright trace | not measured |
| CLS | ≤ 0.1 | same | not measured |
| Year-slider change to updated table | ≤ 100 ms, no network request | Playwright (section 5, P3) | not measured |
| Console errors on any Layer-0 route | 0 | Playwright | not measured |

The JS and timing budgets are my starting proposals, chosen as round numbers with headroom for a Next 15 + React 19 app; tighten them after the first real build.

## 4. Design recommendations for the integrator

These touch files outside this lane, so they are recommendations only.

1. **Keep the JSON out of client chunks where it is cheap to do so.** `src/lib/data.ts` imports all five files in one module. Any `"use client"` component that imports anything from it, including `brl()` or `pct()`, pulls all 236 kB of JSON (about 23 kB gzip) into that chunk. The cost is small, so this is not blocking. The clean fix is to split formatters from data (for example `src/lib/format.ts`) and pass data slices as props from server components. `duel-replay.json` is half the payload and only the duel view needs it.
2. **`next.config.ts` sets `output: "standalone"`.** From general Next.js knowledge, not tested in this lane: Vercel uses its own build output and does not need this setting. For a self-hosted run, `.next/standalone` does not include `public/` or `.next/static`; they must be copied in or `/data/*.json` and all JS return 404. `--build-dir .next` warns when they are missing.
3. **Prefer fully static routes.** If no Layer-0 route uses request-time APIs, `next build` marks each as `○ (Static)`, they are served from the CDN and there is no cold start. Record the route table from the build log in `validation/`. If L1 is not shipped, `output: "export"` gives a server-free deployment and is the strongest fallback; it is incompatible with API routes, so it is a decision for the integrator.
4. **Use system or self-hosted fonts.** `next/font/google` downloads at build time, which fails without network, and a `<link>` to Google Fonts blocks offline first paint. The script warns on both.
5. **Cache headers.** `/data/*.json` changes only on redeploy. `Cache-Control: public, max-age=0, must-revalidate` with ETag is the safe default; avoid `immutable` because the filenames are not content-hashed.
6. **Render the first preset on the server.** The initial HTML should already contain the default preset table, so a judge with slow or blocked JS still sees numbers and citations. `--url` checks for preset labels in the raw HTML.

## 5. Verification procedure

Run in this order. Each step names the file it should write; none of those files exist yet.

| ID | Step | Command | Pass condition | Evidence file |
|---|---|---|---|---|
| P0 | Static gate | `python3 scripts/compliance/static_fallback_check.py --json validation/static-fallback.json` | exit 0 | `validation/static-fallback.json` |
| P1 | Bundle budget | `npm run build` then the script with `--build-dir .next` | `build.js_budget` passes; all Layer-0 routes static in the build log | `validation/build-routes.txt` |
| P2 | Offline floor | Playwright: load `/`, then `context.setOffline(true)`, then drive every preset × year, open a proof panel, open the duel replay, export CSV | all interactions succeed, zero failed requests, zero console errors | `validation/qa-offline.json` |
| P3 | No-network interaction | Playwright: record requests after `networkidle`, then change preset and year | request count stays 0; update within 100 ms | same file |
| P4 | L1 degradation, only if L1 ships | Playwright `route.abort()` and `route.fulfill({status: 500})` on each call site listed by `source.runtime_network`; also run with the API key unset | UI shows the recorded or static view with the fallback notice within the timeout; no blank state, no invented numbers | `validation/qa-fallback.json` |
| P5 | Value parity | Playwright: for each of the 45 preset rows, compare rendered amounts with `presets.json` after `brl()` formatting | 45/45 equal | `validation/qa-parity.json` |
| P6 | Deployed probe | script with `--url <prod>` | zero-login 200, TTFB within budget, served `/data/*.json` byte-identical to the manifest | `validation/deploy-probe.json` |
| P7 | Web Vitals | Lighthouse mobile preset, 3 runs, report the median and the spread | LCP and CLS within budget | `validation/lighthouse-*.json` |
| P8 | JS disabled | Playwright with `javaScriptEnabled: false` | default preset table and citations visible | `validation/qa-nojs.png` |

Reporting rules: quote TTFB and Lighthouse numbers with run count and vantage point, never a single best run. `--url` measures from one machine with `urllib`; call it a smoke probe, not a latency benchmark. If a number was not measured, the scorecard and README say "not measured".

## 6. What the script checks, and what it does not

`scripts/compliance/static_fallback_check.py` is stdlib-only Python, read-only apart from the optional `--json` output, and makes no network call unless `--url` is given. `--strict` turns warnings into failures.

Checks: manifest hashes; vendored engine hashes; a single contabench commit across artifacts and the release contract; preset completeness (years, money format, cited proof nodes, coverage labels, estimate labelling for 2027+ and for the rate schedule); RFB receipt fields including a non-empty `not_covered` list; replay and scorecard traceability and their "recorded" and "pilot" status strings; scenario-vector self-consistency and half-cent ties; payload budgets; static imports in `src/lib/data.ts`; runtime network call sites and third-party assets under `src/`.

I also ran it on a tampered copy (one proof DAG emptied, one 2033 row relabelled `Alíquota estatutária`, one `fetch` added): it reported 2 fails and 2 warns and exited 1.

It does not check: the correctness of any tax amount (that is contabench and its RFB receipt), rendered UI, real browser timing, forbidden-claim copy in page text, or anything under `src/app/`, which did not exist when it ran. The source scan is a regex over `src/`, so a network call hidden behind a wrapper in another directory or a dependency would be missed; P2 and P3 are the real test.

## 7. Risks

- **Manifest covers five files only.** A new file in `public/data/` (the contract mentions `proofs.json` and `arena*`) is unpinned until `export_static_data.py` lists it; the script warns with `manifest.unlisted`.
- **Regeneration changes every hash in this document.** `generated_at_utc` is in the manifest, so the manifest hash changes on every export even when the data does not. Re-run P0 after any export and update section 2 from its JSON output rather than by hand.
- **Exporter reads `/home/ubuntu/repos/contabench` by absolute path.** The static artifacts cannot be regenerated on a deployment builder; they must be committed. `.gitignore` does not exclude `public/data`, which is correct.
- **Vendored engine is a partial copy** (three files). It is provenance, not a runnable second engine, and must stay that way.
- **`scripts/compliance/` belongs to the compliance lane** in `contracts/release-contract.json`. This lane added one file there under its mandate; another file, `scripts/compliance/common.py`, appeared from a different lane during this work and was not touched.
