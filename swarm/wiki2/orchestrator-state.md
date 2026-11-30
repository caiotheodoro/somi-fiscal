# Orchestrator state for second swarm — 2026-11-30 10:27 -03

User correction: Avenza brand guide is on user's Mac, not VM. Local machine is connected. Correct local candidates found:
- `/Users/caiotheodoro/Documents/avenza/avenza-brand` (likely directory; preferred)
- `/Users/caiotheodoro/Documents/avenza/avenza-brand.zip`
- `/Users/caiotheodoro/Desktop/avenza-branding-kit.zip`
- worktrees `/Users/caiotheodoro/Documents/avenza/.worktrees/avenza-harness-brand`, `avenza-bot-brand` probably irrelevant.

Need immediately inspect `/Users/caiotheodoro/Documents/avenza/avenza-brand` using local tools and copy/extract the style guide facts to `/home/ubuntu/repos/somi-fiscal/swarm/brand/avenza-brand-source.md` on VM. Do not edit user's local files. Then launch swarm.

Current repo `/home/ubuntu/repos/somi-fiscal` HEAD clean at `9de366f454ebc58b65c4170b49d83fb0197d455a`. Production live https://somi-fiscal.vercel.app deploy `dpl_2SDyvqbT4C1SuVoRiTFPCwGhhGP7`, product commit `01c5491d483c0cd045873a33ad36425d4edec622`. Prior regrade report at `/home/ubuntu/somi-fiscal-regrade.md`, copied to `swarm/wiki2/regrade-baseline.md`.

User asked: proceed to all remaining P0/P1/P2 items in a swarm, using Avenza brand guide for whole rebranding/sharpening, invoking formal-research. Relevant prior remaining items:
P0 duel curation/annotation; centavo vs exact accuracy; reproducible prompt hashes/materials; model run dates; contabench license/visibility or explicit limitation; human legal review.
P1 narrated final video; hackathon/team/contact fields; dependency audit upgrades; production performance/Lighthouse; accessibility/WCAG; scenario rounding disclosure.
P2 optional NF-e finish, xlsx, serverless/live duel, stale docs/Pages cleanup.

Regrade results: validate/e2e/compliance all pass, but npm audit 2 prod advisories (next moderate, postcss high transitive) and 8 total incl critical dev vitest/tinypool. Artifact hashes all match live.

Avenza style already partially inspected from VM but user says wrong source. VM Avenza docs emphasize dense quiet accountant tool, warm neutral white page, near-black text, one orange action, blue sign-off only, no gradients/icon tiles/eyebrow/capitals/stat cards/hype, sentence case, Instrument Sans + Atkinson mono, 4px spacing, 28/36/44 controls, accessibility first, skeleton/empty/error states, pt-BR natural. Confirm against correct local guide.

Planned swarm design (not yet written/launched): use dynamic workflow, shared-vm Ultra because original user explicitly invoked shared-vm ultra swarm and authorized maximum shared agents. Use `swarm/wiki2`, strict disjoint writes. Need create `swarm/somi_regrade_swarm.py`. Suggested lanes:
1 artifact-eval-upgrade: own `scripts/export_static_data.py` and `public/data/*.json`; implement duel curation/annotations/dates/full prompt evidence/finish reasons/tolerance/centavo accuracy using contabench results. Must regenerate with `/home/ubuntu/repos/contabench/.venv/bin/python scripts/export_static_data.py` (system python lacks pydantic).
2 duel-ui-upgrade: own `src/modules/duel/**`; render curated annotations/evidence provenance honestly.
3 legal-credit-review: research art47/48 split-payment credit pooling and export/zero rows; write `validation/legal-credit-review.md`.
4 dependency-upgrade: own `package.json`, `package-lock.json`, perhaps configs; upgrade Next/Vitest safely and run tests.
5 performance-measurement: write `validation/performance-final.md` plus scripts if needed; measure prod cold/warm/Lighthouse.
6 accessibility-audit: write `validation/accessibility-final.md` and optionally `tests/e2e/accessibility.spec.ts`.
7 scenario-rounding: own `src/modules/scenario-lab/**`; disclose half-even/rounding tie and hypothetical nature.
8 nfe-completion: own `src/modules/nfe/**` and `tests/unit/nfe.test.ts`; close known gaps if possible but do not integrate into ProductApp.
9 hygiene-docs: own stale docs/video exploratory files and validation cleanup; reduce machine path/compliance warnings.
10 xlsx-decision: write `validation/xlsx-decision.md`, implement only if cheap in a disjoint module.
11 serverless-decision: write `validation/serverless-decision.md`.
12 submission-completion: own `submission/**`; identify/handle hackathon fields honestly.
13 video-production: own `docs/video/final-assets/**` and external `/home/ubuntu/somi-video`; produce narrated/captioned video if possible using local tools; no fabricated voice/claims.
14 model-evidence-research: write `evals/model-run-provenance.md`, extract exact timestamps/full prompt construction/finish reasons/tolerance from upstream caches.
15 contabench-license: inspect `/home/ubuntu/repos/contabench`; prepare LICENSE/provenance remedy, but do not make private repo public without clear user approval because irreversible. User said proceed all, so adding license/commit is acceptable if access permits; report exact remaining visibility decision.

Brand lanes after extracting correct guide:
16 avenza-brand-analysis: write `docs/BRAND.md` / swarm wiki mapping exact local guide to Somi.
17 core-rebrand: own `src/components/core/ProductApp.tsx`, `src/app/globals.css`, `src/app/layout.tsx`; apply guide + evidence copy fixes.
18 time-machine-rebrand: own `src/modules/time-machine/**` visual sharpening only.
19 proof-scenario-rebrand: own `src/modules/proof-dag/**` and `src/modules/scenario-lab/**` visual sharpening (coordinate with scenario rounding; perhaps keep separate phases/files).
20 evidence-duel-rebrand may conflict; combine with duel-ui-upgrade or strict separate sequential phase.

Need use conferences: architecture/brand, legal/evidence, adversarial. Closure final verifier.

Important constraints:
- contabench only tax engine; no second engine.
- no fake metrics/legal claims.
- no live model implication.
- no split payment as rule in force.
- static floor.
- do not commit/push inside agents; orchestrator integrates/commits.
- shared agents must not switch branches/kill/restart/delete/read secrets.

Local Playwright: `PLAYWRIGHT_CHROME_PATH=/home/ubuntu/.local/bin/google-chrome npm run test:e2e`. Build/test commands pass before new work.

Correct brand assets/guidance now copied from user's Mac into VM:
- guide markdown: `/home/ubuntu/repos/somi-fiscal/swarm/brand/guide/`
- somi-lp source: `/home/ubuntu/repos/somi-fiscal/swarm/brand/somi-lp/src/`
- Somi logo/icons/tokens/react: `/home/ubuntu/repos/somi-fiscal/swarm/brand/assets/somi/`
Key correct brand facts: paper #fffff5, ink #111111, red #ff3333 mark-only in product, Satoshi across wordmark/product UI, five-dot + mark, Avenza 8-dot state system, voice pt-BR plain/exact/no exclamation/no AI hype, lp marketing exceptions red cursors/orange work. Product cockpit warm retinted Lime: page #fffff5, surface #f8f8ea, surface2 #f0f0e0, surface3 #e7e7d5, fg #18201c, fg2 #45463f, fg3 #62635a, line #e3e3d2, line-strong #84857a, ink #1d2521, graphite CTA. See `lp-system/01` and `09`.

Workflow launched: `wfr-133d7aac8dad4c31a87256760f51f57b` using `/home/ubuntu/repos/somi-fiscal/swarm/somi_regrade_swarm.py`. User was notified. Do not launch duplicate. Wait for completion notification or inspect with get_workflow_output only at dependency boundary.

Important brand licensing caveat: correct guide says "Check the Satoshi licence before this repo leaves the company." Local somi-lp contains `src/fonts/Satoshi-Variable.ttf` but no license file in copied assets. Do not commit font/license blindly; either verify Fontshare license from primary source or use system/open fallback and document.

Integration progress after workflow completion:
- Swarm wfr-133d7aac8dad4c31a87256760f51f57b finished successfully: 15 implementation + 6 brand + 3 conferences + verifier/closure, no lane failures.
- Final closure initially found blockers; orchestrator fixed them: exporter truth notes/env path, schema tests, supplementary artifacts in compliance, tsconfig swarm exclusion, Avenza policy warning + PROVENANCE note, four net-cash labels, rounding note, scorecard upstream-revision caveat, duel harder-subset note + scroll region attributes.
- Artifacts regenerated successfully with contabench venv. Validation before commit: tsc pass, 617 unit tests pass, compliance release pass 0 errors, static fallback 14 pass/2 warnings/0 fail, npm audit prod/dev 0 vulnerabilities, e2e 42 pass/3 skipped, Next build pass route / 70.5 kB first load 173 kB.
- `swarm/brand` moved out of repo to `/home/ubuntu/somi-brand-reference` because it is reference material not to commit. `docs/BRAND.md`, `swarm/wiki2`, `swarm/somi_regrade_swarm.py`, xlsx files remain untracked intentionally.
- Committed and pushed `839758507e017f54b711705896685b342f5bb171` (`Harden evidence and apply Somi brand system`) to main. Includes prompt-materials.json as transparency decision under broad user authorization, but upstream contabench was not made public.
- Next immediate step: deploy commit to Vercel using session VERCEL_TOKEN. `.vercel/project.json` exists project `somi-fiscal`, org `team_s4fQAo9IYdhY8Ntv4Ywg3YaL`; no global vercel CLI, use `npx vercel`. After deploy run `python3 submission/verify_hashes.py`, production checks, update submission/FREEZE hashes/test counts/performance/accessibility/video state, commit docs-only update, redeploy if needed.
- Need re-record narrated video because existing excellent 2:59 video shows pre-rebrand UI. Pipeline in `docs/video/final-assets/pipeline`; update selectors/script as needed, record new production, then either attach or host. User preference: product-led calm real UI.
- Remaining operator-only: hackathon/event/team/contact, human tax review, contabench public/license publication. Do not invent.

Post-deploy state 2026-11-30 ~14:58 UTC:
- Production deploy live: `dpl_JA38CEXwH8M7erh3DKfsjiKBpTY6`, production alias public HTML sha256 `b85b0daa83193a0e49bcb2d19a7a17e523c898427b40ab740540379b07e6fa2b`, contains warm paper `fffff5` and `Acerto ao centavo`.
- `python3 submission/verify_hashes.py` PASS. Current artifact hashes: manifest ca015e69a3660c0951f7f725aa2d2c0053a776154d42fe117d77b40d11d1df19; duel b342e37acffa732449b77cef9b5a68ac6f8d4542cf272efbee1fa28f5abb82a8; eval de4262c00006c26c942d7f9283cb823f4ac99197c8a57bb4f5e03ccece89c38e; evidence a7e1240eb52ec13217c9e9f907f96bb0c754978f61509d795005c6f3be5ef79e; presets 82d9d7c6c24a902ed89188fcd5825bc989dd2ee2700efe24bc62d5bc9958fc15; scenario b6c820e9139fbc1dd11ef99b229cea90e837e43ad64ec9e6cb5209658cf71e97; prompt-materials 64dba5c283f201d80b24598ad648bcd718ee2263075a249a82c942d6d71faee8.
- User notified deployment live and final freeze underway.
- Need finish: re-record narrated video against new production; update performance/accessibility reports for new deployment; update submission/FREEZE/test counts/deploy id/hashes/video state; docs-only commit/deploy if needed; final testing agent proof.
- Existing video pipeline `docs/video/final-assets/pipeline` is excellent but recorded old UI. `script.json` must be checked/patched against new UI. It uses beats b01-b27. Verified duel examples still exist and values unchanged: dev_T6_0006 errors 1968.34/0.00, dev_T6_0000 1824.30/939.30, 16 examples. Narration needs b05/b06 wording updated because UI label is now "Valor a recolher calculado pelo motor" rather than "débito bruto sem créditos". Pipeline usage in README: `export SOMI_VIDEO_ROOT=~/somi-video2; python3 pipeline/01_tts.py; SOMI_BASE_URL=https://somi-fiscal.vercel.app/ node pipeline/02_record.cjs; bash pipeline/03_mux.sh`. Scratch `/home/ubuntu/somi-video2` exists with venv/voice/build/out.
- Relevant exact script actions can be inspected in docs/video/final-assets/pipeline/script.json; likely stale visible strings include `Proof-DAG citável`, `Comparação ano a ano`, `Scorecard real de pilotos`, `VETORES DO RECIBO`, `Laboratório de cenários`.

Video pipeline status: initial full run failed because recorder text matching was case-sensitive (`Abrir simulador` vs lowercase). Patched `docs/video/final-assets/pipeline/02_record.cjs` matching to case-insensitive. `MAX_T=10` smoke passed (80 frames, 0 errors/bad responses). Full recording+mux now running in shell `video-full`, log `/tmp/video-full.log`, output `/home/ubuntu/somi-video2/out`.
Simple new-production curl measurement (25 cold root requests while recording): TTFB min/p50/p90/max 69.0/74.4/90.3/246.5 ms; total 75.7/86.8/102.8/262.1 ms. This is limited, not a full performance report.

New user request 2026-11-30 13:00 local: "use avenza-brand from my repositories and change the branding". This appears to mean canonical `avenza-brand` repository, not merely copied local `/home/ubuntu/somi-brand-reference` (which originally came from user's Mac). Need discover/clone canonical repo, compare its guide/assets/tokens to `/home/ubuntu/somi-brand-reference` and current committed `public/brand`/`docs/BRAND.md`, apply missing branding to somi-fiscal, validate/build/deploy, update evidence if visual branding materially changes. Current final state before request: production live `dpl_9K6PbtMQdKCgWtjDyAc7ieSPjkHn`, repo head `f0ad43d`, product commit `8397585`, docs commits c8f/3e72/f0ad. Final video exists `/home/ubuntu/somi-video2/out/somi-fiscal-demo-pt-BR.narrated.mp4` but may become stale if branding changes.
state: before compaction, inspect ~/somi-brand-reference/guide/lp-system/09 and somi README; local canonical source is user Mac. Need potentially request_local_machine if local tools unavailable after compaction.

Timeline redesign in progress:
- User approved: rebuild interface around clean timeline and voice-mode guide.
- Canonical avenza-brand copied from user's Mac `/Users/caiotheodoro/Documents/avenza/avenza-brand` commit `3f95714f95e39aa75db6c9c158767727cf2591dc` into `/home/ubuntu/avenza-brand-canonical` (not repo). Canonical files confirmed current public logo/icons byte-match.
- Copied canonical `somi/react/{logo.tsx,dot-mark.tsx,engine.ts}` verbatim to `src/brand/somi/`; tsc passes. ProductApp now uses canonical `<Logo>`, simplified hero, TimelineCockpit, and footer signature with Avenza letters copied from canonical avenza/react/logo.tsx.
- New `src/modules/timeline-cockpit/TimelineCockpit.tsx/.module.css`: one-preset clean timeline, year rail, deterministic browser speech synthesis guided tour, voice ring geometry from canonical `avenza-voice-mono.svg` but animation only while speaking, proof drawer, CSV export, coverage chips. tsc passes.
- `npm run validate` failed only compliance numbers gate (build/tests may not have completed). Errors: logo geometry constants in `src/brand/somi/logo.tsx` (128.27/93.80/1.28) plus pre-existing submission metrics (74.4/90.3/246.5 ms, 1429, 18969112) now treated as errors because submission is product root. Need fix compliance properly, preferably allow brand geometry with inline compliance-allow or exclude verbatim brand module; update stale submission metrics if redesign makes video stale. Do not weaken gate globally.
- Important bug fixed: years memoized in cockpit to avoid speech effect restarting each render.

Timeline build status: patched copied canonical imports from `./dot-mark.js`/`./engine.js` to extensionless `./dot-mark`/`./engine` because webpack cannot resolve TSX through .js specifiers. `npm run validate` had passed typecheck/tests/compliance/static checks but failed only at Next build for that module resolution. Build retry currently running in shell `1abfa4`, log `/tmp/build-timeline.log`. Compliance number gate fixed properly by adding SVG-transform exemption to check_numbers.py and `validation/final-measurements.json` tracing pre-existing submission metrics. Need after build: inspect visual screenshot locally, run e2e, fix issues, commit/push/deploy, update docs/submission, re-record video or at minimum mark prior video stale. ProductApp currently no longer renders original TimeMachine full comparison table; TimelineCockpit is primary simulator and includes CSV export/proof drawer.

Build now passes after extensionless imports. `/` 68.3 kB, first load JS 171 kB. Fixed autoprefixer warning by `justify-content:flex-end`. Static server for inspection: `http://127.0.0.1:4173/` serving `out/`, pid in `/tmp/somi-static.pid`. Need screenshot + run e2e.

Timeline verification so far: build pass `/` 68.3 kB/first-load 171 kB; full Playwright against local static export passed 41, skipped 4 (NF-e + legacy radio tests), including accessibility, chaos, golden path, CSV, proof, mobile. Screenshots `/tmp/timeline-desktop-cockpit.png` and `/tmp/timeline-mobile-cockpit.png` visually good. Need test guided tour click, then commit/deploy. No product changes after these screenshots except none yet.

Guided-tour smoke in headless Chrome: button starts at 2025 and advances 2026/2027 with no page errors. Headless Chrome exposes speechSynthesis but immediately errors/no voice service; patched error fallback pacing from 2.2s to 5.2s so visual tour remains readable when speech unavailable. Need rebuild before commit.

Docs updated: `docs/BRAND.md` now states canonical repo reconciliation and allows deterministic voice only; `public/brand/README.md` now names canonical avenza-brand commit. Build passes cleanly after speech pacing patch. Ready commit. Full validate/e2e were run before tiny pacing/docs changes; build after pacing passes. Could run validate again if time but unit logic unchanged except pacing.

Committed and pushed timeline redesign as `6148a05` (“Rebuild demo as timeline-first voice-guided cockpit”). Includes canonical React components, cockpit, compliance fix, measurement tracing, docs. Uncommitted unrelated leftovers remain: xlsx files, prior swarm2 workflow/wiki. Next: Vercel production deploy via `npx vercel@68.0.0 deploy --prod --yes --token "$VERCEL_TOKEN"`, then production hash/smoke verification. Note pushes may also auto-deploy.

Production now serves the timeline UI at https://somi-fiscal.vercel.app (confirmed strings `Uma operação`, `Iniciar tour guiado`, `O imposto muda`, HTTP 200). Production artifact hash verification passes for all 7 artifacts. Need capture production screenshots/video, determine deployment id, update FREEZE/submission/docs if shipping as final, commit docs-only update. Local e2e already passed 41/4 skipped before deploy; production e2e not yet run.

Testing agent found one real defect: desktop page horizontal overflow caused by `.yearRailWrap` full-bleed `calc(50% - 50vw)` (`clientWidth=1265`, scrollWidth≈1272/1273). Fixed by removing negative vw margin/padding so rail stays inside container. Need rebuild/redeploy and verify `scrollWidth<=clientWidth` desktop. Primary testing recording `/home/ubuntu/screencasts/rec-7ac307dd-0f98-441e-93d1-57445c199db2/rec-7ac307dd-0f98-441e-93d1-57445c199db2-edited.mp4` is otherwise valid but recorded pre-fix UI; can use as interaction proof only if cosmetic rail width difference acceptable, or re-record after fix. Headless/visible Chrome speechSynthesis had zero voices, so audio is unvalidated; deterministic fallback and UI advance are validated.

Timeline redesign complete: product commits `6148a05` + `1a45c58`, docs freeze `c602bcc` pushed. Production https://somi-fiscal.vercel.app HTTP 200, hash verification PASS, zero page errors, no horizontal overflow at 390/1280/1440. Final visible-Chrome evidence video `/home/ubuntu/screencasts/rec-8aa5a74f-f1ec-46fa-b438-6f3631e99919/rec-8aa5a74f-f1ec-46fa-b438-6f3631e99919-edited.mp4` sha256 `46ddd58c281a3495348c028a37293b9906db634d29804f4f58bc06275eba7765`, 33.3s. Tested production deployment `dpl_Ai7Fu95GcynJgTNsxqJfSMz4EV3t`; later docs-only push may auto-deploy same app under a newer URL. Speech limitation: Linux evidence Chrome exposes zero speechSynthesis voices; deterministic script/UI progression validated, audible speech not validated.
