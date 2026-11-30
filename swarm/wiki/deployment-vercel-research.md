# deployment-vercel-research

Lane kind: research · output: `validation/deployment-notes.md` (full detail, commands, hashes) · inspected
2026-11-30T07:02Z at HEAD `c4c3fbd`. No deploy, commit, push or repo-config change was made.

## Answer

Deploy as a plain Next.js project on the operator's Vercel account with **no `vercel.json` and no Python**; share the
**production domain**, not the generated deployment URL. Python oracle is optional and must degrade to the bundled
static artifacts. If Vercel is unavailable, `output: "export"` yields a 1.2 MB static site hostable anywhere.

## Verified facts (this machine)

- Repo root has no `vercel.json`, `.vercelignore`, `api/`, `requirements.txt`, `pyproject.toml`.
- `next.config.ts` (sha256 `6f30124c…f8dd3830`): `output: "standalone"`, `eslint.ignoreDuringBuilds: true`.
- `src/lib/data.ts` (sha256 `f56a4dec…f3c60a9f`) imports all five `public/data/*.json` at build time; no runtime fetch.
- `public/data` sha256 at inspection equal `artifact-manifest.json` entries (list in deployment notes §2);
  manifest itself `a795efbf…5b5ebcf7`.
- `src/app/` was empty at inspection; the real product build was therefore not run.
- Git: one commit; all product files untracked.
- No Vercel credentials: `npx vercel@latest whoami` → "Logged out" (CLI 68.0.0); no `VERCEL_*` env.
- `vercel deploy --help` (68.0.0) lists `--temporary`, `--prebuilt`, `--prod`, `--yes`.
- Vendored engine fails to import standalone (`ModuleNotFoundError: No module named 'contabench'`); works on
  Python 3.12 + `pydantic>=2.7` with a `sys.modules["contabench"]` alias. System Python is 3.10.12, no pydantic.

## Measurements (scratch probe app in `/tmp/deploy-vercel-research`, not the product)

| Build | Exit | Wall | Peak RSS | Output |
|---|---|---|---|---|
| `output: "standalone"` | 0 | 23.6 s | 827 MB | standalone 64 MB, static 860 KB; `server.js` → `/` 200 |
| `output: "export"` | 0 | 13.5 s | 603 MB | `out/` 1.2 MB, 23 files; `out/data/*` hashes = `public/data/*` |

First Load JS 103 kB (framework baseline only). Vendored-engine cold import ≈ 0.38 s locally (one run).
Logs are uncommitted; sha256 in notes §3.

## Docs-verified only (Vercel docs fetched 2026-11-30; not exercised)

- Standard Protection protects everything except production domains; "All Deployments" also walls production.
  New projects inherit the team default.
- `vercel deploy --temporary`: accountless, builds locally, production target, expires unless claimed; claim URL
  controls the project; not available in CI or linked directories.
- Python runtime: 3.12 default (3.13, 3.14 available); 500 MB bundle limit; `api/*.py` file functions described as
  for existing projects; Python-next-to-another-framework is steered to Services (Beta).

## Conjectures (unverified)

- Root `api/*.py` functions still deploy alongside the Next.js preset. Needs a real preview deployment.
- `output: "standalone"` is ignored/harmless on Vercel.
- The operator's Vercel team default protection is Standard (not checked; no account access).

## Dead ends

- Running the real `next build`: `src/app/` empty at inspection.
- Any actual Vercel deployment or `vercel build`: no credentials, and publishing is outside a research lane.
  `--temporary` was deliberately not run.
- Importing the vendored engine with system Python 3.10 (no pydantic, wrong package name).

## Integration risks

1. Submitting a generated deployment URL instead of the production domain → login wall for judges.
2. Nothing committed → Git import deploys only the initial `README.md`.
3. `scripts/export_static_data.py` hardcodes `/home/ubuntu/repos/contabench`; must not be part of the Vercel build.
4. Path C (static export) closes if any lane adds middleware, server actions or request-time route handlers.
5. A root Python dependency file changes Vercel's detection; add only with a verified preview.
6. No `engines` pin in `package.json` (integrator-owned).
7. If an oracle ships, UI must label static vs live source and never recompute tax client-side.
