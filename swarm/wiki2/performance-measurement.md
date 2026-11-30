# performance-measurement — lane report

Output: `validation/performance-final.md` (new). No product code, config or dependency touched. No install, commit, deploy or process kill.

## Verified facts (measured 2026-11-30 13:31–13:41 UTC)

Target: `https://somi-fiscal.vercel.app/`, deployment `dpl_2SDyvqbT4C1SuVoRiTFPCwGhhGP7`, HTML etag `"a0bcb73d299781199af6849066bd394a"`, static export. Client: VM in Portland, Oregon; edge `pdx1`.

- curl, 40 rounds × 14 URLs × cold/warm = 1,160 requests: all 200, HTTP/2, `x-vercel-cache: HIT`.
  - cold connection TTFB: p50 71.0, p95 89.7, p99 111.3, max 230.6 ms (n = 560). TLS done at p50 53.2 ms.
  - warm connection TTFB: p50 15.9, p95 27.9, p99 38.1, max 228.0 ms (n = 560).
  - `/` only: cold p50 72.8 / p95 90.0 ms; warm p50 16.6 / p95 31.1 ms (n = 40 each).
- Headless Chrome 156, desktop unthrottled, n = 15: cold FCP = LCP p50 208 ms (max 252); warm p50 188 ms (one outlier 1,108 ms); CLS 0.
- Headless Chrome 156, 390 px, 4× CPU, emulated Slow-4G constants, n = 10: cold FCP = LCP p50 1,554 ms (max 1,592); `load` p50 2,250 ms; warm FCP p50 766 ms; blocking time after FCP p50 102 ms; CLS 0.
- 50 page loads: 9 requests each, single origin, 0 console errors, 0 failed requests, no `/data/*.json` fetch at runtime.
- Year button → second animation frame: desktop p50 29.5 ms, max 50.3 ms (270 clicks); 4× CPU p95 73.0 ms cold, 2 of 180 clicks over 100 ms (max 228.6 ms); 0 network requests in 450 clicks.
- First-load payload: 750,010 B raw, 180,810 B gzip, 180,766 B br; about 182.4 kB on the wire with headers. JS 151,906 B br across 5 files; largest raw chunk `app/page-76f2e927225bf322.js` at 275,999 B (47,083 B br).
- `/data/*.json`: 241,526 B raw, 25,434 B gzip, 24,930 B br. All six live hashes equal `git show HEAD:public/data/*`; the five data hashes equal the live `artifact-manifest.json`.
- Cache headers: HTML, `/icon.svg`, `/data/*` → `public, max-age=0, must-revalidate` (conditional GET returns 304); `/_next/static/*` → `public,max-age=31536000,immutable`.
- Every budget proposed in `validation/performance-plan.md` §3 is met for what was observed, with two qualifications: edge-miss TTFB was never observed, and the 100 ms interaction budget was exceeded by 2 of 180 clicks under 4× CPU throttling.

## Inferences (not isolated)

- The desktop-warm outlier (FCP 1,108 ms) and the single 872 ms event duration under 4× CPU are probably VM contention from other swarm lanes (load average 1.5–1.8). Not proven.
- `app/page-….js` carries the bundled artifact JSON (the page makes no data request). Chunk contents were not inspected.

## Dead ends

- Lighthouse: not installed anywhere on the VM; installing is outside this lane. No Lighthouse score exists.
- Edge cache `MISS`: `/?cb=<random>` still returns `HIT`; cannot be forced without a deploy.
- `curl -w '%header{…}'` is unsupported in curl 7.81; headers were captured with `-D` instead.
- Throttled TTFB: CDP network emulation does not show up in `responseStart`, so it is not reported.
- Local `out/` is a different build from the live one (chunk names differ), so it was not used for sizes.

## Unmeasured

Brazil vantage point, real phones, field data (CrUX/INP), other browsers, other times of day, edge-miss latency, per-section interaction timing beyond the year control.

## Integration risks

- Results are tied to `dpl_2SDyvqbT4C1SuVoRiTFPCwGhhGP7`. Any redeploy from this swarm (rebrand CSS, Satoshi font, Next upgrade, regenerated artifacts) makes them stale; rerun before quoting them for the new deployment.
- A Satoshi web font would be the page's first font request; today CLS is 0 with none. Self-host, preload, re-measure.
- `validation/performance-plan.md` §2 lists older hashes and sizes for `presets.json`, `evidence.json` and the manifest. The hygiene/docs owner may want to mark that table as superseded; I did not edit it.
- Scripts and raw data are in `/tmp/somi-perf/` only (sha256 values and full script text are in the report appendices). `/tmp` is not durable; copy to `scripts/` if a rerun is wanted.
