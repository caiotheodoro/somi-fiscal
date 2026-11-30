# Production performance — measured

Lane: `performance-measurement`. Measured 2026-11-30 13:31–13:41 UTC. This file replaces the empty "Measured" column of `validation/performance-plan.md` §3 with results; the plan itself was not edited.

**Scope in one paragraph.** One vantage point (a cloud VM in Portland, Oregon, hitting Vercel edge `pdx1`), one deployment, one ten-minute window. Every response was an edge cache `HIT`. Lighthouse was not run. No measurement was taken from Brazil, from a real phone, or against an edge cache `MISS`. Numbers below describe that setup and nothing wider.

## 1. Target

| Item | Value | How verified |
|---|---|---|
| URL | `https://somi-fiscal.vercel.app/` | — |
| Deployment id | `dpl_2SDyvqbT4C1SuVoRiTFPCwGhhGP7` | `?dpl=` query on every asset URL in the served HTML |
| HTML etag / last-modified | `"a0bcb73d299781199af6849066bd394a"` / `Mon, 30 Nov 2026 08:05:35 GMT` | response headers |
| HTML sha256 (identity) | `f9d9f56d89b74a70c384172a34d135f2a45129682d4139f01435893fb99d2c99` | `curl -H 'Accept-Encoding: identity' \| sha256sum` |
| Repo HEAD at measurement | `9de366f454ebc58b65c4170b49d83fb0197d455a` | `git log -1` |
| Hosting shape | static export (`next.config.ts`: `output: "export"`), served by `server: Vercel` | file + header |

There is no serverless function on this path, so "cold" cannot mean a function cold start. Definitions used here:

- **cold (curl)**: a new `curl` process per request — fresh DNS lookup, TCP and TLS handshake, HTTP/2.
- **warm (curl)**: a request on an already-open HTTP/2 connection inside one `curl` process.
- **cold (browser)**: a new browser context with an empty HTTP cache.
- **warm (browser)**: a second navigation in the same context, disk cache populated.

Local `out/` holds a different build (chunk names differ from the live ones), so all sizes below were taken from the live responses, not from `out/`.

## 2. Network latency (curl)

Method: `/tmp/somi-perf/curl_bench.sh 40` (Appendix A). 40 rounds; each round fetches 14 URLs cold, then the same 14 warm on one connection. curl 7.81.0, `--compressed` (brotli negotiated). 1,160 timed requests in total. Raw rows: `/tmp/somi-perf/curl_run1.tsv`, sha256 `bb9db0a78f806b4ec0386504963dc874b6ac3fec60cdfefeec033fb7794e6138`.

All 1,160 responses: HTTP 200, HTTP/2, `x-vercel-cache: HIT`, edge `pdx1`. `age` header ranged 1,331–19,723 s.

Pooled over the 14 URLs (ms):

| Mode | n | Phase | min | p50 | p90 | p95 | p99 | max |
|---|---:|---|---:|---:|---:|---:|---:|---:|
| cold | 560 | DNS done | 0.7 | 1.0 | 1.2 | 1.4 | 3.1 | 6.9 |
| cold | 560 | TCP done | 6.4 | 7.6 | 8.2 | 8.4 | 10.4 | 17.3 |
| cold | 560 | TLS done | 50.8 | 53.2 | 56.9 | 62.1 | 81.9 | 92.1 |
| cold | 560 | TTFB | 65.7 | 71.0 | 81.6 | 89.7 | 111.3 | 230.6 |
| cold | 560 | total | 65.8 | 72.8 | 84.3 | 92.3 | 112.0 | 231.0 |
| warm | 560 | TTFB | 13.3 | 15.9 | 22.6 | 27.9 | 38.1 | 228.0 |
| warm | 560 | total | 13.4 | 16.6 | 23.8 | 29.3 | 38.7 | 228.1 |

Times are cumulative from request start, as curl reports them. About 53 of the 71 ms cold median is connection setup; the request itself costs about 16 ms either way.

Selected URLs (ms, n = 40 each):

| Mode | Path | Wire body B | TTFB min | p50 | p90 | p95 | max | total p50 | total p95 |
|---|---|---:|---:|---:|---:|---:|---:|---:|---:|
| cold | `/` | 16,177 | 68.9 | 72.8 | 85.9 | 90.0 | 110.9 | 73.5 | 90.3 |
| warm | `/` | 16,177 | 14.2 | 16.6 | 24.8 | 31.1 | 74.7 | 16.9 | 31.4 |
| cold | `chunks/4bd1b696-….js` (largest wire) | 55,619 | 66.8 | 70.7 | 83.8 | 94.5 | 125.1 | 77.4 | 101.0 |
| warm | `chunks/4bd1b696-….js` | 55,619 | 14.4 | 16.2 | 19.4 | 22.9 | 23.2 | 22.8 | 29.4 |
| cold | `chunks/app/page-….js` | 47,083 | 66.6 | 71.4 | 77.8 | 81.7 | 105.6 | 77.9 | 88.2 |
| cold | `/data/presets.json` | 5,847 | 68.3 | 72.3 | 85.8 | 90.1 | 230.6 | 72.6 | 92.9 |
| cold | `/data/duel-replay.json` | 14,266 | 67.8 | 70.7 | 78.7 | 94.9 | 123.4 | 71.1 | 95.2 |
| warm | `/data/duel-replay.json` | 14,266 | 14.5 | 16.2 | 22.6 | 27.7 | 47.5 | 16.4 | 27.9 |

The other URLs fall in the same bands (cold TTFB p50 70.1–72.8 ms, warm p50 15.1–17.0 ms across all 14).

Other checks, one request each:

- Conditional GET of `/` with `If-None-Match` → `304`, 0 body bytes.
- Three requests to `/?cb=<random>` → all `x-vercel-cache: HIT`. A query string does not bypass the edge cache, so an edge `MISS` could not be produced without a new deployment. **Edge-miss latency is unmeasured.**
- `/nao-existe` → `308` to `/nao-existe/` → `404`, 2,256 B compressed.

## 3. Browser lab measurements

Method: `/tmp/somi-perf/browser_bench.cjs` (Appendix B), driving headless Google Chrome for Testing 156.0.8078.47 through `playwright-core` from the repo's existing `node_modules`. Each iteration: new context → cold load → second load in the same context (warm). After `load` the script waits 3 s, then reads Navigation Timing, paint entries and `PerformanceObserver` buffers (LCP, layout-shift, longtask, event).

Two profiles:

- **desktop**: 1350×940, no throttling. 15 iterations. Raw: `/tmp/somi-perf/desktop.json`, sha256 `ab1cafc5f5da1fff620122c5f765f7c22cc32b03448377b9b3072e65581ad8d5`.
- **mobile-throttled**: 390×844, DPR 3, CPU slowed 4×, network emulated at 562.5 ms latency / 1,474.56 kbps down / 675 kbps up through CDP. These are the constants Lighthouse documents for its DevTools "Slow 4G" mobile throttling; this is an imitation of that profile, not a Lighthouse run. 10 iterations. Raw: `/tmp/somi-perf/mobile.json`, sha256 `069aa07a1313838495e77c04e45174270bb30e0e3d49caea8729515443a0fc4a`.

Results (ms unless noted):

| Profile | Cache | n | Metric | min | p50 | p90 | max |
|---|---|---:|---|---:|---:|---:|---:|
| desktop | cold | 15 | TTFB (`responseStart`) | 33.9 | 36.0 | 42.1 | 50.5 |
| desktop | cold | 15 | FCP | 184 | 208 | 239 | 252 |
| desktop | cold | 15 | LCP | 184 | 208 | 239 | 252 |
| desktop | cold | 15 | `load` event end | 169 | 192 | 202 | 234 |
| desktop | cold | 15 | longest task | 0 | 54 | 69 | 75 |
| desktop | warm | 15 | TTFB | 12.0 | 13.0 | 15.5 | 16.6 |
| desktop | warm | 15 | FCP = LCP | 140 | 188 | 260 | 1,108 |
| desktop | warm | 15 | `load` event end | 107 | 147 | 210 | 758 |
| desktop | warm | 15 | longest task | 0 | 58 | 81 | 313 |
| mobile-throttled | cold | 10 | FCP = LCP | 1,512 | 1,554 | 1,585 | 1,592 |
| mobile-throttled | cold | 10 | `load` event end | 2,243 | 2,250 | 2,279 | 2,472 |
| mobile-throttled | cold | 10 | blocking time after FCP | 99 | 102 | 131 | 315 |
| mobile-throttled | cold | 10 | longest task | 149 | 152 | 181 | 365 |
| mobile-throttled | warm | 10 | FCP = LCP | 744 | 766 | 792 | 796 |
| mobile-throttled | warm | 10 | `load` event end | 914 | 939 | 1,023 | 1,204 |
| mobile-throttled | warm | 10 | blocking time after FCP | 0 | 95 | 156 | 302 |
| mobile-throttled | warm | 10 | longest task | 133 | 148 | 191 | 203 |

Constant across all 50 page loads:

- CLS 0.000.
- 9 requests, one origin (`https://somi-fiscal.vercel.app`), 0 failed requests, 0 console errors, 0 page errors.
- Cold load: 182,372–182,446 B on the wire including headers. Warm load: 153–198 B on the wire (the HTML and `/icon.svg` revalidate; the 7 CSS/JS files come from disk cache).
- No request to `/data/*.json`. The page gets its data from the JS bundle, not from a runtime fetch.
- LCP element: the `<h1>` on desktop, a `<p>` on the 390 px viewport. Both are text; LCP equals FCP in every run.
- Desktop blocking time after FCP was 0 ms in all 30 loads; the single ~55–75 ms long task runs before first paint.

Reading notes:

- The one desktop-warm outlier (FCP 1,108 ms, long task 313 ms) is a single run out of 15. Other swarm lanes were running builds and tests on the same 8-core VM (load average 1.5–1.8 during the run), so local CPU contention is the likely cause. That is an inference, not something I isolated.
- Under CDP network emulation the reported TTFB stayed at 34–52 ms, so the emulated latency does not show up in `responseStart`. Throttled TTFB is therefore not reported. FCP and `load` do reflect the throttle.
- "Blocking time after FCP" is the sum of (long task − 50 ms) for tasks starting after FCP inside the 3 s window. It is close in spirit to Lighthouse TBT but is not the same calculation (no TTI bound).

### Year change in the simulator

Per page load the script clicks each of the nine year buttons (`button[aria-label="Ver <ano>"]`) and times from `click()` to the second `requestAnimationFrame` after it. The figure includes waiting for up to two frames, so about 17–33 ms of it is frame cadence at 60 Hz, not app work.

| Profile | Cache | n clicks | min | p50 | p90 | p95 | max |
|---|---|---:|---:|---:|---:|---:|---:|
| desktop | cold | 135 | 9.9 | 29.5 | 30.8 | 31.7 | 33.7 |
| desktop | warm | 135 | 10.2 | 29.5 | 31.1 | 32.7 | 50.3 |
| mobile-throttled (4× CPU) | cold | 90 | 20.9 | 30.9 | 51.8 | 73.0 | 228.6 |
| mobile-throttled (4× CPU) | warm | 90 | 18.8 | 30.0 | 45.5 | 50.9 | 90.3 |

All 450 clicks ended with `aria-pressed="true"` on the clicked button, and none triggered a network request.

A second pass used four trusted clicks per load and read the Event Timing API (durations are rounded to 8 ms; events under 16 ms are not reported). Longest event per load:

| Profile | Cache | n loads | min | p50 | p90 | max |
|---|---|---:|---:|---:|---:|---:|
| desktop | cold | 15 | 56 | 72 | 93 | 120 |
| desktop | warm | 15 | 64 | 72 | 101 | 152 |
| mobile-throttled | cold | 10 | 64 | 92 | 202 | 872 |
| mobile-throttled | warm | 10 | 64 | 76 | 116 | 152 |

The 872 ms figure is one load out of ten under 4× CPU throttling; the next-highest in that group is 128 ms (the p90 of 202 ms is interpolated between the two). I did not find out which click or handler produced it. This is not an INP measurement: INP is a field metric over a real session.

## 4. Static payload

Sizes are response body bytes from the live site, requested three times with `Accept-Encoding: identity`, `gzip` and `br`.

### First load (what the browser actually fetched)

| Path | Raw B | gzip B | br B | Cache-Control |
|---|---:|---:|---:|---|
| `/` (HTML) | 72,417 | 16,070 | 16,177 | `public, max-age=0, must-revalidate` |
| `/_next/static/css/87deca51a7aa7b58.css` | 12,543 | 3,569 | 3,854 | `public,max-age=31536000,immutable` |
| `/_next/static/css/fad3ea57a84417b5.css` | 36,459 | 7,999 | 8,577 | same |
| `/_next/static/chunks/webpack-3b78185c007750d8.js` | 3,875 | 1,905 | 2,015 | same |
| `/_next/static/chunks/4bd1b696-c023c6e3521b1417.js` | 173,019 | 54,862 | 55,619 | same |
| `/_next/static/chunks/255-805ca6c300328cda.js` | 174,889 | 47,532 | 46,632 | same |
| `/_next/static/chunks/main-app-f9b5d20365cb8be2.js` | 557 | 557 | 557 | same |
| `/_next/static/chunks/app/page-76f2e927225bf322.js` | 275,999 | 48,064 | 47,083 | same |
| `/icon.svg` | 252 | 252 | 252 | `public, max-age=0, must-revalidate` |
| **Total, 9 requests** | **750,010** | **180,810** | **180,766** | |
| of which JS (5 files) | 628,339 | 152,920 | 151,906 | |
| of which CSS (2 files) | 49,002 | 11,568 | 12,431 | |

`polyfills-42372ed130431b0a.js` (112,594 raw / 39,797 gzip / 41,343 br) is referenced with `nomodule` and was not fetched by Chrome 156 in any run.

Chrome negotiated brotli; the 182.4 kB wire figure in §3 is the 180,766 B br total plus response headers.

### Downloadable artifacts under `/data/`

Not fetched by the page; these exist for download and hash checking.

| Path | Raw B | gzip B | br B | Live sha256 | = `git show HEAD:public/data/…` | = live manifest |
|---|---:|---:|---:|---|---|---|
| `presets.json` | 104,434 | 6,299 | 5,847 | `82d9d7c6c24a902ed89188fcd5825bc989dd2ee2700efe24bc62d5bc9958fc15` | yes | yes |
| `duel-replay.json` | 116,312 | 14,261 | 14,266 | `ac18257dc5fdc98dbbb5a19bbb0fd7ad271ded6770708f2dd7d1f3fd922a6e3e` | yes | yes |
| `eval-scorecard.json` | 12,854 | 2,209 | 2,104 | `ac719566263bd12015f6cd75be674462c59bee22833a5b52b8214e56b83a54ab` | yes | yes |
| `evidence.json` | 3,841 | 1,423 | 1,464 | `a7e1240eb52ec13217c9e9f907f96bb0c754978f61509d795005c6f3be5ef79e` | yes | yes |
| `scenario-vectors.json` | 2,425 | 492 | 505 | `b6c820e9139fbc1dd11ef99b229cea90e837e43ad64ec9e6cb5209658cf71e97` | yes | yes |
| `artifact-manifest.json` | 1,660 | 750 | 744 | `21a0a433a2f3913b2905b75f7f92c5c31227378ac1a940fa7aeff6e6c4841191` | yes | n/a |
| **Total** | **241,526** | **25,434** | **24,930** | | | |

All `/data/` files are served with `Cache-Control: public, max-age=0, must-revalidate`.

`presets.json`, `evidence.json` and the manifest differ in hash and size from the table in `validation/performance-plan.md` §2. That table predates the deployed commit; the live files match HEAD.

## 5. Against the budgets in `validation/performance-plan.md` §3

Those budgets were proposals by an earlier lane, not external standards.

| Metric | Budget | Measured here | Result |
|---|---|---|---|
| Each `/data/*.json`, raw | ≤ 200 kB | max 116,312 B | within |
| Each `/data/*.json`, gzip | ≤ 25 kB | max 14,261 B | within |
| All `/data/*.json`, gzip | ≤ 40 kB | 25,434 B | within |
| Any client JS chunk, gzip | ≤ 170 kB | max 54,862 B | within |
| All client JS chunks, gzip | ≤ 450 kB | 152,920 B fetched (192,717 B counting the unfetched `nomodule` polyfill) | within |
| TTFB, first request after idle | ≤ 3,000 ms | cold-connection max 230.6 ms of 560; edge `MISS` not observed | within for what was observed; edge-miss case unmeasured |
| TTFB, warm p50 | ≤ 800 ms | 15.9 ms (curl), 13.0 ms (browser) | within |
| LCP, mobile emulation, throttled | ≤ 2.5 s | p50 1,554 ms, max 1,592 ms, n = 10, emulated | within, lab emulation only |
| CLS | ≤ 0.1 | 0.000 in 50 loads | within |
| Year change → updated view | ≤ 100 ms, no network request | desktop max 50.3 ms of 270; 4× CPU p95 73.0 / 50.9 ms, max 228.6 ms of 180; 0 requests | within on desktop; under 4× CPU 2 of 180 clicks exceeded 100 ms |
| Console errors | 0 | 0 in 50 loads | within |

## 6. Not measured

- **Lighthouse.** Not installed on the VM (`which lighthouse` empty, not in `node_modules`, not in the `npx` cache). Installing packages is outside this lane. There is no Lighthouse score, no Speed Index, no TTI, and no Lighthouse-defined TBT.
- **Brazil.** The client was in Portland, Oregon (AS22348) and every request was served by `pdx1`, a few milliseconds away. Latency from São Paulo or elsewhere in Brazil, where the intended users are, is unknown. Expect the connection-setup share to differ; I have no data on by how much.
- **Edge cache miss / first request after a deploy.** Every response was a `HIT`.
- **Real devices and field data.** No physical phone, no CrUX, no RUM. INP is not available.
- **Other browsers.** Chrome 156 only.
- **Time of day.** One ten-minute window.
- **Sections below the fold.** Only the initial load and the year control were timed. The duel, proof explorer and scenario toggle were not timed individually.
- **Later deployments.** Results apply to `dpl_2SDyvqbT4C1SuVoRiTFPCwGhhGP7`. The swarm is changing styles, dependencies and artifacts; a redeploy needs a rerun.

## 7. Observations for the integrator

Recommendations only; nothing was changed.

1. `app/page-….js` is 276 kB raw (47 kB br), the largest file by raw size. It is the chunk that has to carry the bundled artifact JSON, since the page makes no `/data/` request; I did not open the chunk to confirm its exact contents. Loading the duel replay on demand would shrink it, at the cost of a runtime fetch the static floor currently avoids. At 47 kB compressed this is not pressing.
2. Under 4× CPU the hydration long task is about 150 ms. That is the main-thread cost to watch if the rebrand adds client code.
3. If Satoshi is added as a web font, it will be the first font request on a page that today has none and CLS 0. Self-host it, preload it and rerun §3 for CLS.
4. To get a Lighthouse number, the dependency lane or the user can run `npx lighthouse https://somi-fiscal.vercel.app/ --preset=desktop` and the default mobile preset from a machine where installing it is acceptable.

## Appendix A — `curl_bench.sh`

sha256 `885f8e57c56e5cd5a358de1ccb5c678ae6507703476d20c8e0e042611b832267`. Summary script `curl_stats.py` sha256 `b3747ad73a4354d43ff469005f4af107f1776ae1d83519f826101302b4b7bb78` (linear-interpolated percentiles).

```bash
#!/usr/bin/env bash
# usage: curl_bench.sh N OUT.tsv   (cold = new curl process per request; warm = one process, reused HTTP/2 connection)
set -u
N=${1:-30}; OUT=${2:-curl.tsv}
B=https://somi-fiscal.vercel.app
D='?dpl=dpl_2SDyvqbT4C1SuVoRiTFPCwGhhGP7'
URLS=(
"$B/"
"$B/_next/static/css/87deca51a7aa7b58.css$D"
"$B/_next/static/css/fad3ea57a84417b5.css$D"
"$B/_next/static/chunks/webpack-3b78185c007750d8.js$D"
"$B/_next/static/chunks/4bd1b696-c023c6e3521b1417.js$D"
"$B/_next/static/chunks/255-805ca6c300328cda.js$D"
"$B/_next/static/chunks/main-app-f9b5d20365cb8be2.js$D"
"$B/_next/static/chunks/app/page-76f2e927225bf322.js$D"
"$B/data/presets.json"
"$B/data/duel-replay.json"
"$B/data/eval-scorecard.json"
"$B/data/evidence.json"
"$B/data/scenario-vectors.json"
"$B/data/artifact-manifest.json"
)
FMT='%{url_effective}\t%{http_code}\t%{http_version}\t%{num_connects}\t%{time_namelookup}\t%{time_connect}\t%{time_appconnect}\t%{time_starttransfer}\t%{time_total}\t%{size_download}'
echo -e "mode\titer\turl\tcode\thttpv\tnconn\tdns\ttcp\ttls\tttfb\ttotal\tbytes\tvcache\tage\tenc\tvid" > "$OUT"
H=$(mktemp -d)
hdr(){ local f=$1 k; for k in x-vercel-cache age content-encoding x-vercel-id; do printf '\t%s' "$(grep -i "^$k:" "$f" | tail -1 | cut -d' ' -f2- | tr -d '\r')"; done; echo; }
for i in $(seq 1 $N); do
  for u in "${URLS[@]}"; do
    printf '%s' "$(curl -s -o /dev/null -D $H/c --compressed -w "cold\t$i\t$FMT" "$u")" >> "$OUT"; hdr $H/c >> "$OUT"
  done
  # warm: one process; first request primes the connection (labelled prime), rest reuse it
  args=(); k=0
  for u in "$B/" "${URLS[@]}"; do
    if [ $k = 0 ]; then args+=(-o /dev/null -D $H/w0 -w "prime\t$i\t$FMT\n" "$u")
    else args+=(--next -s --compressed -o /dev/null -D $H/w$k -w "warm\t$i\t$FMT\n" "$u"); fi
    k=$((k+1))
  done
  k=0
  curl -s --compressed "${args[@]}" | while IFS= read -r line; do printf '%s' "$line" >> "$OUT"; hdr $H/w$k >> "$OUT"; k=$((k+1)); done
  sleep 1
done
```

## Appendix B — `browser_bench.cjs`

sha256 `216c35a85e3dcf88903d89693680d5f2efad27da71e94a059fea041d9da2a5e1`. Run as `node browser_bench.cjs desktop 15 desktop.json` and `node browser_bench.cjs mobile 10 mobile.json`. Summary script `browser_stats.py` sha256 `12e36dd9d4a4bacb06643c14e7c7f568765759d573795510316d9b8e55b12270`. The `started` field in the JSON output is the time the file was written, not the start time.

```js
// usage: node browser_bench.cjs <profile: desktop|mobile> <N> <out.json>
const { chromium } = require('/home/ubuntu/repos/somi-fiscal/node_modules/playwright-core');
const URL_ = 'https://somi-fiscal.vercel.app/';
const [profile, Ns, out] = process.argv.slice(2);
const N = +Ns;
const P = {
  desktop: { viewport: { width: 1350, height: 940 }, cpu: 1, net: null },
  // Lighthouse "devtools" mobile throttling constants (Slow 4G): 562.5 ms latency, 1474.56 kbps down, 675 kbps up, 4x CPU
  mobile: { viewport: { width: 390, height: 844 }, cpu: 4, isMobile: true, deviceScaleFactor: 3,
            net: { offline: false, latency: 562.5, downloadThroughput: 1474.56 * 1024 / 8, uploadThroughput: 675 * 1024 / 8 } },
}[profile];
const INIT = () => {
  window.__m = { lcp: null, cls: 0, long: [], fcp: null, ev: 0 };
  try {
    new PerformanceObserver(l => { for (const e of l.getEntries()) window.__m.lcp = { t: e.startTime, size: e.size, tag: e.element && e.element.tagName, cls: e.element && String(e.element.className).slice(0, 60) }; }).observe({ type: 'largest-contentful-paint', buffered: true });
    new PerformanceObserver(l => { for (const e of l.getEntries()) if (!e.hadRecentInput) window.__m.cls += e.value; }).observe({ type: 'layout-shift', buffered: true });
    new PerformanceObserver(l => { for (const e of l.getEntries()) window.__m.long.push([e.startTime, e.duration]); }).observe({ type: 'longtask', buffered: true });
    new PerformanceObserver(l => { for (const e of l.getEntries()) window.__m.ev = Math.max(window.__m.ev, e.duration); }).observe({ type: 'event', durationThreshold: 16, buffered: true });
  } catch (e) {}
};
async function measure(context, label) {
  const page = await context.newPage();
  const cdp = await context.newCDPSession(page);
  await cdp.send('Network.enable');
  if (P.net) await cdp.send('Network.emulateNetworkConditions', P.net);
  if (P.cpu > 1) await cdp.send('Emulation.setCPUThrottlingRate', { rate: P.cpu });
  const reqs = []; const errors = []; const failed = [];
  page.on('console', m => { if (m.type() === 'error') errors.push(m.text().slice(0, 200)); });
  page.on('pageerror', e => errors.push('pageerror ' + String(e).slice(0, 200)));
  page.on('requestfailed', r => failed.push(r.url()));
  cdp.on('Network.responseReceived', e => reqs.push({ id: e.requestId, url: e.response.url, status: e.response.status, fromDisk: !!e.response.fromDiskCache, proto: e.response.protocol, cc: e.response.headers['cache-control'], vc: e.response.headers['x-vercel-cache'] }));
  const sizes = {}; const memCache = [];
  cdp.on('Network.loadingFinished', e => { sizes[e.requestId] = e.encodedDataLength; });
  cdp.on('Network.requestServedFromCache', e => memCache.push(e.requestId));
  await page.goto(URL_, { waitUntil: 'load', timeout: 120000 });
  await page.waitForTimeout(3000); // settle: late LCP candidates, hydration long tasks
  const m = await page.evaluate(() => {
    const n = performance.getEntriesByType('navigation')[0];
    const fcp = performance.getEntriesByName('first-contentful-paint')[0];
    const res = performance.getEntriesByType('resource');
    return { ttfb: n.responseStart, dcl: n.domContentLoadedEventEnd, load: n.loadEventEnd, navTransfer: n.transferSize, navEncoded: n.encodedBodySize, navDecoded: n.decodedBodySize, proto: n.nextHopProtocol,
      fcp: fcp ? fcp.startTime : null, lcp: window.__m.lcp, cls: window.__m.cls, long: window.__m.long,
      resCount: res.length, resTransfer: res.reduce((a, r) => a + r.transferSize, 0), resEncoded: res.reduce((a, r) => a + r.encodedBodySize, 0), resDecoded: res.reduce((a, r) => a + r.decodedBodySize, 0),
      origins: [...new Set(res.map(r => new URL(r.name).origin))], hydratedButtons: document.querySelectorAll('button[aria-label^="Ver 20"]').length };
  });
  m.tbt = m.long.filter(([s]) => m.fcp == null || s >= m.fcp).reduce((a, [, d]) => a + Math.max(0, d - 50), 0);
  m.longCount = m.long.length; m.longMax = m.long.reduce((a, [, d]) => Math.max(a, d), 0); delete m.long;
  // interaction: click each year button; time from click dispatch to the next painted frame with the new state
  const before = reqs.length;
  const inter = [];
  for (const y of [2025, 2026, 2028, 2029, 2030, 2031, 2032, 2033, 2027]) {
    const r = await page.evaluate(async (y) => {
      const b = document.querySelector(`button[aria-label="Ver ${y}"]`);
      if (!b) return null;
      const t0 = performance.now();
      b.click();
      await new Promise(r => requestAnimationFrame(() => requestAnimationFrame(r)));
      const t1 = performance.now();
      return { ms: t1 - t0, pressed: b.getAttribute('aria-pressed') };
    }, y);
    inter.push(r); await page.waitForTimeout(150);
  }
  m.interaction = inter; m.interactionNetworkRequests = reqs.length - before;
  // trusted input clicks (Event Timing API; durations are rounded to 8 ms by the browser, entries < 16 ms are not reported)
  for (const y of [2030, 2033, 2025, 2027]) { await page.click(`button[aria-label="Ver ${y}"]`); await page.waitForTimeout(250); }
  m.maxEventDuration = await page.evaluate(() => window.__m.ev);
  m.requests = reqs.map(r => ({ url: r.url.replace(URL_, '/').replace(/\?dpl=.*/, ''), status: r.status, fromDisk: r.fromDisk, mem: memCache.includes(r.id), wire: sizes[r.id], proto: r.proto, cc: r.cc, vc: r.vc }));
  m.wireTotal = m.requests.reduce((a, r) => a + (r.wire || 0), 0);
  m.errors = errors; m.failed = failed; m.label = label;
  await page.close();
  return m;
}
(async () => {
  const browser = await chromium.launch({ headless: true, executablePath: '/home/ubuntu/.local/bin/google-chrome' });
  const runs = [];
  for (let i = 0; i < N; i++) {
    const context = await browser.newContext({ viewport: P.viewport, isMobile: !!P.isMobile, deviceScaleFactor: P.deviceScaleFactor || 1, locale: 'pt-BR' });
    await context.addInitScript(INIT);
    runs.push(await measure(context, 'cold'));   // empty HTTP cache, new connection
    runs.push(await measure(context, 'warm'));   // same context: disk cache populated
    await context.close();
    process.stderr.write(`${profile} ${i + 1}/${N}\n`);
  }
  require('fs').writeFileSync(out, JSON.stringify({ profile, P, N, ua: await browser.version(), started: new Date().toISOString(), runs }, null, 1));
  await browser.close();
})();
```

The scripts and raw outputs live in `/tmp/somi-perf/` on the orchestrator VM. They are not committed, because this lane may write only this file and its wiki report; copy them into `scripts/` if the measurement should be rerun after the rebrand deploys.

## Addendum — integrated rebrand deployment, 2026-11-30

The measurements above are for pre-rebrand deployment `dpl_2SDyvqbT4C1SuVoRiTFPCwGhhGP7` and must not be quoted for the current interface. The integrated deployment is `dpl_JA38CEXwH8M7erh3DKfsjiKBpTY6` at product commit `839758507e017f54b711705896685b342f5bb171`; production build output was `/` 70.5 kB and first-load JS 173 kB.

A limited root-document curl probe of the new production alias (25 fresh curl processes, same build VM, edge cache hits; not a browser or Lighthouse run) measured TTFB min/p50/p90/max 69.0/74.4/90.3/246.5 ms and total time 75.7/86.8/102.8/262.1 ms. The maxima coincided with concurrent video encoding on the VM and should be read as noise-affected. No edge-miss, Brazil, real-device or Lighthouse measurement is claimed here.
