# Serverless oracle and request-time duel: ship/cut decision (the shipped duel is a recorded replay, not live)

Lane: `serverless-decision` (research). Written 2026-11-30 ~13:35 UTC against repo HEAD `9de366f454ebc58b65c4170b49d83fb0197d455a` and production `https://somi-fiscal.vercel.app`. No serverless code was written, nothing was deployed, and no model was called.

## Decision

| Enhancement | Decision | One-line reason |
|---|---|---|
| Request-time model duel (`/api/duel` calling a model per visit, replacing the recorded replay) | **Cut. Do not build for this submission.** | It cannot meet the evidence contract (every number traceable to a hashed, committed artifact), needs a paid secret behind a public zero-login URL, and the recorded runs give no latency data to size a timeout. |
| Serverless contabench oracle (`/api/oracle`, custom inputs) | **Cut from this release. Technically feasible; keep as a documented post-submission option.** | The engine is not the obstacle (measured below). The obstacles are an unverified Vercel deployment path that touches the framework detection of the live floor, and per-row coverage/legal labelling that exists only for the 5 reviewed presets. |
| Simulated "live" replay (typing/streaming animation of recorded output) | **Cut. Do not build.** | It implies live inference, which the contract forbids, and adds no evidence. |
| In-browser artifact hash check (SHA-256 of `/data/*.json` against the manifest) | **Optional, static-safe. Recommended only if the duel/core UI lanes have spare capacity.** | The only "live-ish" idea that strengthens evidence and needs no server. Not implemented here (outside this lane's ownership). |

The regrade item P2-15 ("no live-ish duel or serverless oracle enhancement") should be closed as **cut by decision**, not left as open work.

## Verified facts

Production and repo state (measured 2026-11-30, single run from this VM, edge `pdx1`):

- `GET /` returns 200, 72,417 B, `x-vercel-cache: HIT`, TTFB 0.079 s. This is one warm sample, not a latency distribution.
- `GET /api/oracle` and `GET /api/duel` return 308 (trailing-slash redirect), then 404 at `/api/oracle/`. `POST /api/oracle` also 308. No function is deployed.
- The five data artifacts served by production match the working tree byte for byte:
  - `duel-replay.json` `ac18257dc5fdc98dbbb5a19bbb0fd7ad271ded6770708f2dd7d1f3fd922a6e3e`
  - `presets.json` `82d9d7c6c24a902ed89188fcd5825bc989dd2ee2700efe24bc62d5bc9958fc15`
  - `eval-scorecard.json` `ac719566263bd12015f6cd75be674462c59bee22833a5b52b8214e56b83a54ab`
  - `evidence.json` `a7e1240eb52ec13217c9e9f907f96bb0c754978f61509d795005c6f3be5ef79e`
  - `scenario-vectors.json` `b6c820e9139fbc1dd11ef99b229cea90e837e43ad64ec9e6cb5209658cf71e97`
  - `artifact-manifest.json` itself: `21a0a433a2f3913b2905b75f7f92c5c31227378ac1a940fa7aeff6e6c4841191` (served = local).
  Other lanes may regenerate artifacts during this swarm; these are the values at the time above.
- `next.config.ts` line 6 sets `output: "export"` and line 9 `trailingSlash: true`. There is no `vercel.json`, no `api/` directory, no `requirements.txt`/`pyproject.toml` in the repo root.
- `src/` contains no `fetch(`, `XMLHttpRequest`, `WebSocket`, `sendBeacon` or `EventSource` call outside tests (grep). The product makes no runtime data request today.
- `tests/e2e/chaos.spec.ts` lines 199 and 224–241 already sabotage `**/api/**` (abort, 500 HTML, hang). These tests pass today trivially because nothing calls `/api`; they are not evidence that a live feature would degrade correctly.
- `scripts/compliance/check_forbidden_claims.py` line 103 flags `ao vivo`/`live`/`real-time` wording as `claim.live-model-run` unless hedged. Any live feature adds copy that this gate is built to resist.

Engine feasibility (measured locally with the upstream checkout's `.venv/bin/python`, which reports Python 3.15.2, pydantic 2.14.4):

- `engine/contabench_vendored/` is three source files, 42,841 B (`schema.py` 7,137; `rules/registry.py` 17,551; `rules/transition.py` 18,153). Hashes match `engine/VENDORED_PROVENANCE.json`.
- It imports `contabench.schema` and `contabench.rules.registry`, so it needs a `sys.modules` alias for `contabench`, `contabench.schema`, `contabench.rules` and `contabench.rules.registry` before `rules.transition` loads. With that alias it imports unmodified.
- Cold process import, 5 runs: 0.079–0.086 s in-process, 0.10–0.11 s wall, about 31–33 MB RSS.
- `evaluate_transition` over the 45 preset rows: median 0.019 ms, max 0.060 ms per call.
- **Parity: 45 of 45 rows** recomputed by the vendored engine equal `public/data/presets.json` on both `answer` and `proof_dag` (JSON-normalised comparison). The vendored copy is a faithful stand-in for upstream on the preset grid.
- System `python3` is 3.10.12 without pydantic; upstream declares `requires-python = ">=3.12"`.

Recorded-run facts relevant to a live duel (from `contabench/results/llm_runs/*.usage.jsonl` in the upstream checkout, 16 files, 2,810 records, model `opencode-go/deepseek-v4.1-flash`):

- **No latency or timestamp field exists.** Fields are `task_id`, `prompt_sha256`, `finish_reason`, `prompt_tokens`, `completion_tokens`, `reasoning_tokens`, `list_cost_usd`, `attempts`.
- Completion tokens per call: p50 10,832; p90 24,209; p95 30,915; max 67,872.
- `finish_reason`: 2,726 `stop`, 84 `length` (3.0%).
- Attempts: 2,689 calls took 1 attempt; 121 (4.3%) needed 2–6.
- List cost per call: median US$ 0.00668, p95 US$ 0.01611, max US$ 0.03198; US$ 20.85 total.
- Upstream runner (`contabench/src/contabench/harness/api_runner.py` lines 251, 285) uses up to 6 retries and a 900 s socket timeout per attempt, and needs `OPENCODE_API_KEY` plus an `x-opencode-session` header (lines 202–207).

Vercel documentation (fetched 2026-11-30, not exercised by a deployment):

- `https://vercel.com/docs/functions/runtimes/python` (last updated 2026-08-12): available Python versions 3.12 (default), 3.13, 3.14. "To run a Python backend and a frontend together in one project, you can use Services." File-based Python functions in the `api` directory are described as supported for existing projects.
- `https://vercel.com/docs/functions/limitations` (last updated 2026-08-24): maximum duration "Hobby: 300s default and maximum"; Python bundle limit 500 MB uncompressed; functions run in one region by default (`iad1`).

## Inferences (not measured)

- A request-time model call would probably be slow. Median output is about 10.8k tokens, mostly reasoning tokens, and upstream allows 900 s per attempt. No tokens-per-second figure is recorded, so no latency number is stated here. What is certain is that the upstream timeout (900 s) is three times the Hobby function ceiling (300 s), and that a judge's three-minute session is shorter than both.
- A live answer would differ from the recorded one from run to run. It would have no entry in `artifact-manifest.json`, so the scorecard and the duel would show numbers of two different evidentiary grades side by side.
- The measured cold import (0.08 s) will not transfer to Vercel: different Python version (3.15.2 here, 3.12–3.14 there), different hardware, plus platform cold start. It only shows that the engine itself is small.
- Root `api/*.py` next to a Next.js static export might deploy on the current platform, or might require Services. Both statements come from documentation; neither was tried.

## Why the request-time model duel is cut

1. **Evidence contract.** The product claim is that every number traces to a committed, hashed artifact. A request-time model answer cannot. The duel's value is the recorded, re-checkable gap against the engine reference; a fresh sample adds variance, not evidence.
2. **Secret behind a zero-login URL.** The function would hold a paid provider key and be callable by anyone. With no auth by design, protection would need rate limiting and a spend cap that do not exist in this repo. Per-call list cost is small (median US$ 0.0067) but unbounded in count.
3. **No basis for a timeout.** There is no recorded latency. Choosing a timeout would be a guess; showing a latency number would be fabrication under the contract's `fabricated_llm_errors_or_latency_numbers` clause.
4. **Prompt reproducibility gets worse, not better.** The statute-conditioned arm is built by contabench's prompt builder and statute corpus, neither of which is vendored. A serverless port would be a second prompt path whose hashes do not match the recorded `prompt_sha256` values. Regrade item P0-3 is already about this gap.
5. **Failure rate is not negligible.** 3.0% of recorded calls ended on `length` and 4.3% needed retries. In a live demo these become visible failures or silent fallbacks; the contract forbids the second.
6. **Swarm rule.** "No live model implication" is a hard rule for this release.

## Why the serverless oracle is cut from this release

The engine side is ready: small, one dependency, 45/45 parity, sub-millisecond evaluation. The cut is for these reasons:

1. **Deployment path is unverified and touches the floor.** Adding a root Python dependency file changes what Vercel detects for a project that is currently a pure static export serving 200 with matching hashes. The documented route for Python beside another framework is Services; `validation/deployment-notes.md` section 5 recorded it as Beta. Settling this needs a preview deployment, which no lane in this swarm may perform, and a failed detection would put the zero-login floor at risk for an optional feature.
2. **Coverage and legal labels exist only for presets.** `coverage_for_row` lives in `scripts/export_static_data.py`, not in the engine. An arbitrary input would return engine numbers without the reviewed coverage label, and the RFB receipt covers fuzz vectors for `vBC`/`vIS`/`vCBS`/`vIBS`/`pRedAliq`, not arbitrary rows (`validation/rfb-receipt-review.md`). Legal copy was machine-reviewed for five presets only, and no human tax professional has reviewed any of it (regrade P0-6).
3. **Post-2026 rates.** A free-input oracle makes estimated reference rates look like a calculator of settled law for any transaction a visitor types. The preset grid keeps that framing under control with the "Alíquota estimada" label per row.
4. **No consumer.** There is no custom-input UI. Building one crosses into files owned by the core and time-machine lanes, and adds input validation, error states and e2e coverage for a path judges are not asked to take.
5. **Runtime mismatch.** Local measurements used Python 3.15.2. Vercel offers 3.12–3.14. The vendored engine was not run on any of those in this lane (the pre-existing `cpython-312.pyc` files suggest an earlier 3.12 import, which is not a test result).
6. **Auditability gain is small.** A judge still cannot read the private upstream repository. A hosted function proves that some code returns the same numbers, which the static artifacts plus vendored source and hashes already let them check offline.

## Conditions to revisit the oracle after submission

All of these, in order. If any fails, the oracle stays hidden (contract `promotion_bar.layer1`).

1. A Vercel **preview** deployment with the function added serves `/` at 200 without login, and all five artifact hashes match the manifest.
2. The function runs the vendored files unmodified (hashes equal `engine/VENDORED_PROVENANCE.json`) through the alias shim, on a Vercel-supported Python version, with `pydantic` as the only dependency and a `BaseHTTPRequestHandler`-style handler (no web framework in the dependency file).
3. A parity test in CI: function output for the 45 preset rows equals `presets.json` exactly.
4. Inputs are restricted to an allowlisted, typed set. Rows outside the preset grid carry an explicit "fora da conferência RFB / sem revisão jurídica" label and the estimated-rate label for 2027 onward.
5. The UI calls it with an `AbortController` timeout, keeps the static row on any non-200, timeout or shape mismatch, and labels the source of each number. No TypeScript tax arithmetic in the fallback.
6. Measured cold and warm latency and failure rate from production are written to a committed file under `validation/` before any latency is mentioned in copy.
7. `tests/e2e/chaos.spec.ts` `/api` sabotage cases are re-run with the feature on, so they test a real call path.

The request-time model duel has no revisit path under the current contract; the recorded replay stays. It would need the contract itself to change (a new evidence class for unhashed outputs), plus auth or rate limiting.

## The static-safe alternative, if wanted

A "conferir hashes" control in the evidence area: fetch `/data/*.json`, compute SHA-256 with Web Crypto, compare with the bundled manifest, and show match or mismatch per file.

- It is live in the honest sense: the judge's browser checks the served bytes. It involves no model, no secret, no server code.
- It must be labelled as integrity of served files, not as verification of tax correctness.
- It introduces the first runtime `fetch` in `src/`. It needs a timeout and an error state, and the existing `DATA_GLOB` chaos cases (`tests/e2e/chaos.spec.ts` lines 198–222) would then exercise a real path. `crypto.subtle` requires a secure context; production is HTTPS.
- Owner would be the duel-ui or core lane. Not implemented in this lane. Priority below every P0 and P1 item.

## Dead ends

- Sizing a live-duel timeout from recorded runs: impossible, no latency or timestamps in the usage logs.
- Proving the Vercel Python path: impossible without a deployment; this lane may not deploy.
- Checking the Vercel plan (Hobby or Pro) of the project: not determined; the 300 s figure applies to Hobby and is the conservative assumption.
- Services Beta status: taken from `validation/deployment-notes.md`; the Services page was not re-fetched in this lane.

## Integration notes

- Copy to keep unchanged: `src/modules/duel/copy.ts` line 11 ("Gravado, não ao vivo.") and README line 13 already state the decision correctly.
- `validation/performance-plan.md` tier "L1 optional live features" and `docs/SHARPENED-BRIEF.md` experimental choices 1 and 4 can now be described as resolved: static-only oracle and replay-first duel, by this decision. Those files belong to other lanes.
- `tests/e2e/chaos.spec.ts` `/api` cases are harmless but vacuous while no `/api` caller exists. Keeping them is fine; describing them as fallback evidence is not.
- Side effect of this lane's measurement: the first import run wrote five git-ignored `cpython-315.pyc` files under `engine/contabench_vendored/**/__pycache__/`. They are ignored by `.gitignore` line 11, do not affect hashes of vendored sources, and were left in place because this lane may not delete files. Later runs used `PYTHONDONTWRITEBYTECODE=1`.
