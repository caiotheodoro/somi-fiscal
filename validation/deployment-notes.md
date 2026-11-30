# Deployment notes — zero-login production on Vercel

Lane: `deployment-vercel-research` · inspected 2026-11-30T07:02Z · repo HEAD `c4c3fbd` (working tree mostly untracked).
Nothing was deployed, committed or pushed by this lane. All build measurements come from a scratch copy in
`/tmp/deploy-vercel-research` (not committed) with a 2-file probe app, because `src/app/` was empty at inspection time.

"Zero-login" here means: **a visitor opens the production URL and uses the product without any account or password.**

## 1. Recommendation (short)

1. **Primary: plain Next.js on Vercel, no `vercel.json`, no Python in production.** The app is already static-first:
   `src/lib/data.ts` imports the five `public/data/*.json` artifacts at build time, so pages prerender with no runtime
   backend. Let Vercel auto-detect the Next.js preset (build `next build`, install `npm ci` from `package-lock.json`).
2. **Share the production domain (`<project>.vercel.app` or a custom domain), never the per-deployment generated URL.**
   Under Vercel's default-recommended "Standard Protection", generated deployment URLs and previews require a Vercel
   login; only production domains are public.
3. **Python oracle = optional progressive enhancement, off by default.** If it is missing, slow or failing, the UI must
   keep serving the static contabench-generated rows. Never fall back to recomputing tax in TypeScript (that would be a
   second engine).
4. **Fallback if Vercel itself is unavailable:** switch `output` to `"export"` and host the 1.2 MB `out/` folder on any
   static host. Verified to build in the scratch copy.

## 2. Verified facts about this repo (static inspection)

| Fact | Evidence |
|---|---|
| No `vercel.json`, `.vercelignore`, `api/`, `requirements.txt`, `pyproject.toml` at repo root | `ls` at inspection time |
| `next.config.ts` sets `output: "standalone"`, `eslint.ignoreDuringBuilds: true` | sha256 `6f30124c…f8dd3830` |
| `package.json` has `build: next build`; no `engines` field; no `vercel` dependency | sha256 `7763450b…7d7e08c0` |
| Lockfile present (so Vercel will use npm) | `package-lock.json` sha256 `626db153…be7e8283` |
| Installed: Next 15.5.29, React 19.3.1; local Node v22.12.0, npm 10.9.0 | `node_modules/*/package.json`, `node -v` |
| Data is bundled at build time, not fetched at runtime | `src/lib/data.ts` lines 1–5, sha256 `f56a4dec…f3c60a9f` |
| Static artifacts total 236,086 bytes (6 files incl. manifest) | `wc -c public/data/*.json` |
| Contract requires `production_url_zero_login`; "generated static artifacts are the production floor" | `contracts/release-contract.json` sha256 `8c7ea03c…e9f07ada` |
| Only one commit exists; every product file is untracked | `git status --short`, `git log` |
| `.gitignore` already excludes `.vercel/`, `.next/`, `out/`, `.env*` | sha256 `6bd42364…1a0e0d95` |
| No Vercel credentials on this machine: CLI reports "Logged out"; no `~/.vercel`; no `VERCEL_*` env; only `GITHUB_TOKEN` is offered as a secret | `npx vercel@latest whoami` (CLI 68.0.0) |

`public/data` hashes at inspection time (match `public/data/artifact-manifest.json`):

```
ac18257dc5fdc98dbbb5a19bbb0fd7ad271ded6770708f2dd7d1f3fd922a6e3e  duel-replay.json
ac719566263bd12015f6cd75be674462c59bee22833a5b52b8214e56b83a54ab  eval-scorecard.json
870872834a241eb9966548ef4688920a158609f7c8b7e3f4d44b24318a1b0c64  evidence.json
3fafe4eb28c22536257db71fa4180d5c1c0f55cc0a45cd027ddb9f1da521756a  presets.json
b6c820e9139fbc1dd11ef99b229cea90e837e43ad64ec9e6cb5209658cf71e97  scenario-vectors.json
a795efbfe713e55187ddd8cb77b7c549792b02170eb05c89a2b8fe365b5ebcf7  artifact-manifest.json
```

## 3. Measurements (scratch copy, probe app only — NOT the real product)

Probe = repo `package.json`, lockfile, `tsconfig.json`, `next.config.ts`, `public/`, `src/lib/` + a minimal
`src/app/layout.tsx` and `page.tsx` that imports all five datasets through `@/lib/data`. 8 cores, 31 GB RAM.

| Config | Result | Wall | Peak RSS | Output |
|---|---|---|---|---|
| `output: "standalone"` (repo config as-is) | exit 0, `/` prerendered static (○) | 23.6 s | 827 MB | `.next/standalone` 64 MB, `.next/static` 860 KB |
| `output: "export"` (scratch-only edit) | exit 0, `/` prerendered static (○) | 13.5 s | 603 MB | `out/` 1.2 MB, 23 files |

- First Load JS for `/`: 103 kB in both builds (framework baseline; real pages will be larger).
- `node .next/standalone/server.js` served `/` with HTTP 200 (4,146 bytes).
- `out/data/*.json` hashes are byte-identical to `public/data/*.json` above.
- Log hashes (uncommitted, `/tmp/deploy-vercel-research/`): `build-standalone.log` `1e04ac64…ce2699ba`,
  `build-export.log` `c5e9369f…ac43e334`.

These numbers only show that the toolchain, path alias and JSON imports build cleanly. They say nothing about the
real app's build time or bundle size. Re-measure once `src/app/` exists.

## 4. Deployment paths

### Path A — Vercel project on the operator's account (recommended for the submission URL)

Needs a human with a Vercel account once; visitors need nothing.

1. Integrator commits and pushes (currently nothing is tracked, so a Git import would deploy an empty repo).
2. Either import `caiotheodoro/somi-fiscal` in the Vercel dashboard (Next.js preset auto-detected, leave all build
   settings default), or from a clean checkout: `npx vercel@latest login` then `npx vercel@latest deploy --prod`.
   The first deployment of a new project is always production (Vercel CLI docs).
3. Project Settings → Deployment Protection: keep **Standard Protection** or **None**. **Do not select "All
   Deployments"** — that puts the production domain behind Vercel login too. Check the team default as well, since new
   projects inherit it.
4. Record the production domain and the deployed git SHA in `PROVENANCE.md` (compliance lane owns that file).

No environment variables are required for the static-first build.

### Path B — `vercel deploy --temporary` (no Vercel account at all; smoke test only)

Documented at `vercel.com/docs/deployments/deploy-without-logging-in` and present in `vercel deploy --help` of CLI
68.0.0. Per docs: builds locally, uploads the prebuilt output, always targets production, prints a live URL plus a
claim URL, and **expires after a server-set period unless claimed**. Not available in CI or in an already-linked
directory.

- **Not executed by this lane** (publishing is an operator decision; behaviour is docs-verified only).
- The claim URL controls the project. Treat it as a secret; do not paste it into reports or commits.
- Unsuitable as the final submission URL unless the operator claims it before expiry.

### Path C — static export (fallback if Vercel or the server runtime is unavailable)

Change `output: "standalone"` to `output: "export"` in `next.config.ts` (integrator-owned file), run `next build`,
host `out/`. Works on Vercel, GitHub Pages, Cloudflare Pages, or Vercel Drop (accountless Drop accepts static sites
only, per docs).

Constraints that the other lanes must respect for Path C to stay open: no middleware, no server actions, no
request-time route handlers, no `next/image` default loader, no `cookies()`/`headers()`; dynamic routes need
`generateStaticParams`. CSV export and NF-e parsing must run client-side.

### Local/Docker fallback

`output: "standalone"` is already set, so `node .next/standalone/server.js` works after copying `public/` and
`.next/static/` next to it (standard Next.js standalone requirement; only `/` HTML was probed here).

## 5. Python serverless: what it would take, and the fallback

Verified locally:

- `engine/contabench_vendored/` is **not importable as shipped**: its modules import `contabench.schema` and
  `contabench.rules.registry` (e.g. `rules/transition.py` lines 19–20), and no `contabench` package exists in this repo.
  `python3 -c "import contabench_vendored.rules.transition"` → `ModuleNotFoundError: No module named 'contabench'`.
- With a one-line alias (`sys.modules["contabench"] = contabench_vendored`) and `pydantic>=2.7` on Python 3.12, the
  import succeeds and exposes `evaluate_transition` (cold import ≈ 0.38 s on this VM, single run, not a Vercel number).
- Only third-party dependency of the three vendored files: `pydantic` (`schema.py` line 9).
- Upstream declares `requires-python >=3.12`; this VM's system Python is 3.10.12 without pydantic.

From Vercel docs (fetched 2026-11-30, not exercised):

- Python versions 3.12 (default), 3.13, 3.14; dependencies from `requirements.txt` / `pyproject.toml`; standard bundle
  limit 500 MB uncompressed.
- File-based `api/*.py` functions (`handler` / `app` / `application`) are described as supported for **existing**
  projects; for Python next to another framework the docs now point to **Services**, which is labelled Beta.
- A Python framework preset (FastAPI/Flask/Django in the dependency file) takes precedence over file-based functions.

Consequences if the engine lane adds `api/oracle/**`:

- It needs a root dependency file listing `pydantic` only — keep FastAPI/Flask out of it and use a
  `BaseHTTPRequestHandler` handler, so no Python framework preset is triggered.
- It needs the alias shim or a real `contabench` package layout; file hashes in `engine/VENDORED_PROVENANCE.json`
  (sha256 `6545d39b…dbaea584`) must still match, so do not rewrite the vendored imports.
- Whether root `api/*.py` deploys alongside the Next.js preset on today's Vercel is **unverified** — it can only be
  settled by a real deployment.

Required fallback behaviour (so production never depends on Python):

1. Every number shown by default comes from the bundled static artifacts.
2. A live-oracle call, if present, has a short timeout and on any non-200/timeout/shape mismatch the UI keeps the
   static row and labels the source ("artefato estático" vs "oráculo ao vivo").
3. Inputs outside the precomputed preset grid are shown as "not covered", not estimated client-side.
4. The oracle stays hidden unless a production check passes (contract `promotion_bar.layer1`).

## 6. Post-deploy zero-login check (run from a machine with no Vercel cookies)

```bash
URL=https://<production-domain>
curl -sS -o /dev/null -w '%{http_code} %{url_effective}\n' -L "$URL/"          # expect 200, host unchanged
curl -sS -L "$URL/" | grep -ci 'vercel.com/login\|Authentication Required'      # expect 0
curl -sS "$URL/data/artifact-manifest.json" | sha256sum                         # compare with committed file
curl -sS -o /dev/null -w '%{http_code}\n' "$URL/api/oracle"                     # 404 is fine if oracle not shipped
```

A 401, or a redirect to `vercel.com`, means Deployment Protection covers the URL being tested (wrong URL or
"All Deployments" scope). Also open the URL in a private browser window before submitting.

## 7. Risks for the integrator

- **Wrong URL submitted**: generated deployment URLs are login-walled under Standard Protection. Submit the
  production domain.
- **Nothing is committed**: Git-based deploys see only `README.md` from the initial commit until the tree is pushed.
- **Private engine repo**: `scripts/export_static_data.py` hardcodes `/home/ubuntu/repos/contabench`; it cannot run
  in Vercel's build. Keep artifact generation out of the build command and commit `public/data/*.json`.
- **`npm run validate` is not the Vercel build**: Vercel runs `next build` only; type errors fail it (type checking
  is on), lint does not (`ignoreDuringBuilds`). Playwright/vitest are devDependencies and are not run.
- **No `engines` pin**: Vercel picks its project-default Node version. Next 15.5.29 accepts Node ≥ 20; pin
  `"engines": {"node": "22.x"}` if reproducibility matters (integrator-owned file).
- **`output: "standalone"` on Vercel**: expected to be harmless but not verified by a real deployment here.
- **Adding a root `requirements.txt`/`pyproject.toml`** changes what Vercel detects; do it only together with a
  verified preview deployment.
