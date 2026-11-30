# dependency-upgrade

Lane: implementation. Files changed: `package.json`, `package-lock.json` (and `node_modules/` via `npm install`). Nothing else touched. No commit made.
Environment: node v22.12.0, npm 10.9.0, base commit `9de366f454ebc58b65c4170b49d83fb0197d455a`.

## Result

| | before | after |
|---|---|---|
| `npm audit` (all) | 8 (2 critical, 2 high, 4 moderate) | 0 |
| `npm audit --omit=dev` | 2 (1 high postcss, 1 moderate next) | 0 |
| `package.json` sha256 | `9e358473…8d2196` | `83ba396c4523c10166a0f3b8dfc75860ff18227e0138246cc611d8b9916dd370` |
| `package-lock.json` sha256 | `626db153…8e7e8283` | `e0a740ee73ea66c687d6871833635a9362d8b541ff62a74735dfe8144e89d215` |

Unfixable advisories: none remaining. Raw audit JSON: `/tmp/audit-before.json`, `/tmp/audit-after.json` (VM-local, not in repo).

## Changes to `package.json`

- `next` `^15.1.3` -> `^15.5.29` (range floor only; 15.5.29 was already installed and is the newest 15.x, dist-tag `backport`).
- `@playwright/test` `^1.49.1` -> `^1.65.1` (range floor only; 1.65.1 already installed and is latest).
- `vitest` `^2.1.8` -> `^5.1.2` (installed 2.1.9 -> 5.1.2).
- new devDependency `vite` `^7.3.8` (installed 5.4.21 transitive -> 7.3.8 direct).
- new `"overrides": { "postcss": "^8.5.23" }` (next's exact pin 8.4.31 -> 8.5.34).

Advisories cleared (before-state ranges from `npm audit`):
- postcss <=8.5.22 (high; GHSA-qx2v-qp2m-jg93, -6g55-p6wh-862q, -fxqj-rqcc-2cmp, -r28c-9q8g-f849) and next (moderate, via postcss only) -> override.
- vitest <=4.1.10 (critical; GHSA-5xrq-8626-4rwp), @vitest/mocker <=4.1.11, vite-node, tinypool <=2.1.1 (critical; GHSA-5gmw-xhrv-c9v3, -85c8-ppgw-ccpr) -> vitest 5.1.2 (tinypool and vite-node leave the tree).
- vite <=6.4.3 (high, 8 GHSAs), esbuild <=0.24.2 (GHSA-67mh-4wv8-2f99) -> vite 7.3.8 / esbuild 0.28.2.

## Why these choices (verified)

- Next 16 not taken. `npm audit fix --force` proposes next@16.4.6, but `next.config.ts` (not this lane's) sets `eslint: {...}` and `package.json` has `next lint`; a major bump would need edits outside ownership. Next 16.4.6 itself ships postcss 8.5.23, so the override puts Next 15 on the same postcss line. Compatibility of that with Next 16's removed options was not tested.
- `vite` pinned to 7 on purpose. With vitest 5 alone npm resolves vite 8.4.0 (rolldown/oxc), and 6 test files then fail at import with "Failed to parse source for import analysis ... make sure to not set jsx to preserve" (`tsconfig.json` has `"jsx": "preserve"`). Fixing that needs `vitest.config.ts`, outside ownership. vite 7.3.8 (esbuild) gives exact parity with the old stack.
- vitest 4.1.12 rejected: npm 10.9.0, 10.9.4 and 10.9.11 all crash on install with `Cannot read properties of null (reading 'edgesOut')` (arborist `#loadPeerSet`); only npm 11 resolved it. vitest 5.1.2 + vite 7 installs with the VM's npm 10.9.0.
- Lockfile was regenerated from scratch (the old lock's vite 5.4.21 produces ERESOLVE against vitest 5's peer range). Diff vs old lock for packages present in both: only vitest and its helpers (chai, magic-string, std-env, tinybench, tinyexec, es-module-lexer, why-is-node-running), vite, esbuild (0.21.5 -> 0.28.2), rollup (4.69.0 -> 4.69.1) and postcss changed version; next, react, react-dom, typescript, @types/*, @playwright/test are unchanged. Lock package entries 151 -> 142; re-running `npm install` leaves the lock byte-identical.

## Measurements

Clean export of HEAD `9de366f` (`git archive`), `npm ci`, old deps in `/tmp/head-old`, new deps in `/tmp/head-new`:

| step | old deps | new deps |
|---|---|---|
| `tsc --noEmit` | exit 0 | exit 0 |
| `vitest run` | 14 files; 557 passed, 2 skipped | 14 files; 550 passed, 7 expected fail, 2 skipped |
| `next build` (static export) | exit 0, `/` 46.9 kB, first load 150 kB | exit 0, same sizes |
| `scripts/compliance/run_all.py` | not run | PASS, errors=0 warnings=87 |
| `scripts/compliance/static_fallback_check.py` | not run | 14 pass, 2 warn, 0 fail |

- "7 expected fail" is vitest 5 counting `test.fails` cases separately; 550 + 7 = 557, exit 0.
- Both emitted CSS files are byte-identical old vs new (`87deca51a7aa7b58.css` sha256 `f2797bc2…`, `fad3ea57a84417b5.css` sha256 `170fdd56…`), so the postcss 8.4.31 -> 8.5.34 override did not change output on HEAD.
- 27 files in `out/` both ways. JS chunk hashes differ between the two directories; the page chunk is the same size (275999 bytes) and differs in webpack module ids. Inference: ids depend on the absolute build path. Not proven by a same-path rebuild.

Snapshot of the live working tree (other lanes' in-flight edits, `swarm/` excluded), old vs new deps: identical in both, 32 failed / 525 passed / 2 skipped, the same 8 `tsc` errors, and `next build` fails on the same type error (`src/modules/duel/DuelReplayPanel.tsx:58`, missing `within_tolerance`). Those are not dependency-caused.

In the repo itself after the final install: `vitest run` 5 failed / 585 passed (15 files), all 5 in `tests/unit/artifactSchemas.test.ts` (another lane's in-flight work; the tree moves between runs); `tsc --noEmit` 0 errors outside `swarm/`.

## Not done / unverified

- `npm run validate` was not run in the repo root, to avoid overwriting the shared `out/` while other lanes work. Its steps were run on the HEAD export instead (table above).
- `npm run test:e2e` not run. Playwright's installed version is unchanged (1.65.1).
- Vercel / GitHub Actions not exercised. CI uses `node-version: 22` + `npm ci`; `npm ci` with npm 10.9.0 on the new lock works locally. vitest 5.1.2 requires node `^22.12.0 || ^24 || >=26` and vite 7 requires `^20.19 || >=22.12`; the VM is exactly 22.12.0.

## Integration risks

- `npm run typecheck` in the repo root currently fails because `tsconfig.json` includes `**/*.ts(x)` and so compiles the untracked `swarm/brand/somi-lp/src` (missing `framer-motion`, `@/brand/dot-mark`, etc.). Not dependency-related; someone owning `tsconfig.json` should exclude `swarm` or that directory must not be committed.
- Anyone who later removes the `vite` devDependency will get vite 8 and the JSX import failures described above unless `vitest.config.ts` is adjusted.
- The `postcss` override is global (applies to vite too, which already wanted `^8.5.6`). Drop it when moving to Next >= 16.4.
- `npm ls` reports two extraneous packages in `node_modules` (`@emnapi/runtime@1.11.3`, `@img/sharp-wasm32@0.35.6`); they are not in the lockfile and I did not delete them.
- Other lanes that ran tests during the ~2 minutes when vitest 5 + vite 8 was installed (before the vite 7 pin) may have seen spurious JSX import failures; rerun.
