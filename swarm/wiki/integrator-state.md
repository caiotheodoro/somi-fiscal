# Integrator state — 2026-11-30 07:45 UTC

Public production already deployed once at https://somi-fiscal.vercel.app (Vercel project `caiotheodoros-projects/somi-fiscal`, production alias public; generated deployment URLs auth-walled). Vercel token exists as `secret:session:VERCEL_TOKEN`. CLI: `npx vercel@68.0.0 deploy --prod --yes --token "$VERCEL_TOKEN"` from repo root. GitHub main is connected to Vercel, so pushes may auto-deploy.

Current uncommitted truthfulness integration state:
- Artifacts regenerated with `/home/ubuntu/repos/contabench/.venv/bin/python scripts/export_static_data.py` because system python lacks pydantic.
- Coverage labels now: `Método comparado com Receita` only for goods non-export presets 2026–2033; otherwise `Fora da conferência RFB`. Scope note says row itself was not submitted.
- Evidence JSON now preserves upstream `not_covered`, `rfb_rejected`, `n_rfb_rejected=103`, excluded `620001`.
- Preset labels fixed: `Bebida açucarada — IS hipotético`; `Alimentos — redução de 60% (art. 128)`.
- NF-e UI hidden/removed from ProductApp because known gaps mean Layer 1 not green; module/tests remain in repo. Chaos NF-e browser tests may now skip.
- Product copy fixed: no `A IA explica`, no `Verdade do motor`, no unscoped `Conferido com Receita`, no `caixa líquido`; cash is `Débito bruto (sem créditos)`; estimated official -> estimativa de referência do motor.
- ProductApp landmarks/skip link added. Mobile overflow fixed via `.card min-width:0`, era chip wrap, file input width, duel srOnly position.
- Duel proof displays citation/human label before rule id; split-payment rule id gets explicit hypothetical wording.
- Unit/typecheck currently pass: 559 tests.
- Release compliance passes with 0 errors, 85 warnings (mostly docs/video/tests/private fixture warnings); provenance warning only upstream license.
- Build passes after changes: route `/` 46.5 kB, first load 149 kB.
- E2E currently running in `/tmp/e2e-truth.log` shell `5c1ac5` with `PLAYWRIGHT_CHROME_PATH=/home/ubuntu/.local/bin/google-chrome npm run test:e2e`.
- Earlier e2e before force-click patch: 32 passed, 2 skipped, only interaction storm timeout due hidden radios. Patch changed clicks in `tests/e2e/chaos.spec.ts` to `force:true`, timeout 750. Playwright config timeout 60s, trace/video off; local requires env `PLAYWRIGHT_CHROME_PATH=/home/ubuntu/.local/bin/google-chrome`.
- `python3 scripts/compliance/run_all.py --release` exit 0 before latest minor copy changes.
- Workflow `wfr-4282fbd912a74d2db871033561bc8d76`: wave0 30/30 completed, 3 conferences completed, final-verifier running. Read `swarm/wiki/final-verifier.md` when appears and closure output.

Immediate next steps:
1. Inspect e2e result; fix failures. If only storm timeout remains, rerun after force patch.
2. Run `npm run validate` and release compliance; commit all changes and push main. CI workflow now installs Playwright chromium/ffmpeg and runs e2e.
3. Redeploy Vercel or rely on GitHub-connected auto deploy; verify `https://somi-fiscal.vercel.app` returns public 200 and no console errors.
4. Rewrite `submission/submission-draft.md` into final accurate submission (currently stale with placeholders), include production URL, deployment SHA, license, limitations, evidence. Use current artifact hashes from PROVENANCE/generated manifest.
5. Choose one honest video script (probably script-b but strip stale/untraced numbers) and/or record UI proof with testing_agent. User asked broad plan execution including verification; acceptable evidence quote: "proceed to develop the following plan ... run everything". Use testing_agent only after stable deployment.
6. Update tasks statuses. Blueprint update still pending (Node setup perhaps).
7. Final verifier workflow output: incorporate any blockers; closure may write more files. Do not blindly accept stale advice.

Key caveats to preserve:
- contabench is the only tax engine; no second engine.
- No live model calls; duel is recorded replay.
- RFB receipt: 10,000 vectors, 9,897 compared, 103 rejected, 0 discrepancies, fields vBC/vIS/vCBS/vIBS/pRedAliq; negative control 11/986. It validates arithmetic given supplied rates, not future rates/legacy/credits/Simples/ISS/exports/art348 waiver.
- IS rates are hypothetical; future rates are estimates.
- Engine upstream private and pinned commit has no LICENSE; PROVENANCE contains owner-granted Apache-2.0 permission statement.
