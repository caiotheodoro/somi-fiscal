# e2e-chaos — Playwright chaos / resilience suite

Lane: implementation. Owned file: `tests/e2e/chaos.spec.ts` (675 lines, sha256 `e3542529ac6d7560ee3f2026e36b0142742322cd2be5cf853b6393fedada28fd`).
No other repository file was touched.

**Status: written and mechanically validated against throwaway fixtures; NOT yet run against the real Somi Fiscal app.**
When the lane started `src/app/` was empty and nothing listened on `127.0.0.1:3000`. `src/app/page.tsx` appeared while I was finishing; I did not start a server or build.

## What the suite covers (24 tests)

| Group | Tests | What is asserted |
|---|---|---|
| Baseline hygiene | 3 | Home answers 2xx with no login redirect; no `pageerror`, no `console.error`, no failed or 5xx same-origin request; hostile query string/hash renders normally and fires no dialog; unknown route is not a 5xx. |
| Data / API failure fallback | 10 | Eight injected faults (`**/data/*.json*` aborted, 503, corrupt JSON, wrong-shape JSON; `**/api/**` aborted, 500 HTML, hanging; all third-party origins down), then network dropped after load, then a check that the degraded page shows no `R$` amount that the healthy page lacks. |
| Hostile NF-e XML | 2 | 14-sample corpus by paste, plus 4 extra files by upload (PNG renamed `.xml`, UTF-16 BOM, 8 MB file, markup in file name). Skips with a stated reason if no visible `<textarea>` / no `input[type=file]`. |
| Mobile viewport | 6 | 320x568, 390x844, 844x390: no page-level horizontal overflow (names offending elements, ignores content inside its own scroller), controls not clipped, controls operable. |
| Interaction storms | 3 | Three sweeps of every slider/select/radio/tab/`aria-pressed` button; garbage typed into free-form inputs; reload and back/forward. |

"Healthy floor" in every group means: more than 200 characters of visible text, a year in 2025–2033 visible, no Next.js crash surface, and no `NaN` / `undefined` / `[object Object]` / `Infinity` in visible text.

XML containment checks per sample: main thread still responds, internal entity canary not expanded (`SOMI_ENTITY_CANARY` is never literal in the payload), no `/etc/passwd` content, no dialog, no injected `img[src=x]` / `[onerror]` / `svg[onload]` node, no uncaught error, and no request whose URL or POST body carries the raw-XML marker or targets `xxe-canary.invalid` / `file:`.

## Verified facts

- `npx tsc --noEmit -p .` reports 0 errors in `tests/e2e/chaos.spec.ts` (root `tsconfig.json` includes `**/*.ts`, so this file is part of `npm run typecheck`). Other lanes' files had errors at the time (`src/modules/proof-dag/index.ts` TS2307); not mine.
- Installed `@playwright/test` is 1.65.1 (`node_modules/@playwright/test/package.json`).
- `src/lib/data.ts` imports the five `public/data/*.json` artifacts statically, so they are bundled; the "data requests fail" tests are expected to pass by construction unless a module adds a runtime `fetch`.
- `public/data/presets.json` `years` is 2025..2033 with 5 presets; the year regex in the suite is tied to that. Hash per `public/data/artifact-manifest.json`: `3fafe4eb28c22536257db71fa4180d5c1c0f55cc0a45cd027ddb9f1da521756a` (I did not recompute it).
- No `playwright.config.*` and no `vitest.config.*` exist in the repo root.
- No Playwright browser is installed (`~/.cache/ms-playwright` absent). The only Chrome is `/opt/.devin/chrome/chrome/linux-156.0.8078.47/chrome-linux64/chrome`; `channel: "chrome"` fails because `/opt/google/chrome/chrome` does not exist.

## Measurements (fixture runs only — these say nothing about the real app)

Run with a config in `/tmp/chaos-lane/pw.config.ts` (`executablePath` set to the Chrome above, 1 worker) against two hand-written static pages served by `python3 -m http.server`:

| Fixture | Result | Wall time |
|---|---|---|
| `/tmp/chaos-lane/good` (bundled data, safe XML handling, responsive) | 24 passed | 30.8 s |
| `/tmp/chaos-lane/bad` (needs runtime data, `innerHTML` of XML, POSTs raw XML, 1200 px wide) | 20 failed, 2 passed, 2 skipped | 29.8 s |

The bad fixture failed for the intended reasons: uncaught rejection on load, `NaN` after interaction under every fault, horizontal overflow at all three widths (offender named, `right=1208`). The two skips were correct (no file input, no free-form input). The two passes were the 404 route and the invented-amounts check (that fixture shows no `R$` amount at load).

Gap in this validation: on the bad fixture the paste test stopped at its first sample on an uncaught error, so the XSS, entity-expansion and raw-XML-exfiltration assertions were never individually shown to fire. They are exercised only in the passing direction.

An earlier good-fixture run failed 9 tests because the fixture itself fetched a 404 `/api/oracle`; that confirmed the clean-console gate catches same-origin 404s.

## Integration risks (need the integrator; outside my ownership)

1. **Vitest will collect this file.** `npm test` is `vitest run` with no config, and Vitest's default include matches `tests/e2e/*.spec.ts`. Importing `@playwright/test` under Vitest throws, so `npm run validate` will fail until a `vitest.config.ts` excludes `tests/e2e/**`. Unverified by execution (I did not run Vitest), but it follows from the default glob.
2. **No Playwright config.** `npm run test:e2e` needs a `playwright.config.ts` with `testDir: "tests/e2e"`, a `baseURL`, a `webServer`, and a browser. The spec reads `baseURL`, else `PLAYWRIGHT_BASE_URL` / `BASE_URL`, else `http://127.0.0.1:3000`.
3. **Browser binary.** Either `npx playwright install chromium` or `launchOptions.executablePath` pointing at the Chrome above.
4. **Strict console gate.** Baseline, mobile and storm tests fail on any `console.error`, including React hydration warnings and same-origin 404s (favicon is exempt). Run against `next start`, not `next dev`, or expect dev-only noise.
5. **Possible false positives against the real UI** (unverified until run):
   - The word `undefined` or `NaN` rendered legitimately (e.g. inside a proof-DAG JSON dump) trips `BROKEN_RENDER`.
   - `hammerControls` clicks up to 16 tabs / `aria-pressed` buttons and returns to the first one; if the first toggle is not the simulator view and no 2025–2033 year is visible there, the floor check fails.
   - `findXmlSurface` takes the first visible `<textarea>`; if a non-NF-e textarea ships first, the paste test targets it.
   - The 8 MB upload and 20,000-deep nesting samples assume the parser enforces a size limit before parsing; a slow parser can exceed the 10 s responsiveness poll.
6. **Not covered:** cold load while fully offline (no service worker exists, so it cannot work), forbidden-claim copy checks (legal / golden-path lanes), CSV export content, WebKit/Firefox.

## Dead ends

- `channel: "chrome"` — binary not at the path Playwright expects; switched to `executablePath`.
- Could not test the real app: no shell, no server, no config at lane start.

## Process note

I started two `python3 -m http.server` processes on ports 38471/38472 for the fixture runs and stopped them with `pkill -f "http.server 3847[12]"`. The pattern matched only those two; no other process was touched. Fixture files and logs remain under `/tmp/chaos-lane/`.

## How to run

```bash
# after a playwright.config.ts exists and the app is served
PLAYWRIGHT_BASE_URL=http://127.0.0.1:3000 npx playwright test tests/e2e/chaos.spec.ts
# without a repo config, the throwaway one works:
PLAYWRIGHT_BASE_URL=http://127.0.0.1:3000 node_modules/.bin/playwright test -c /tmp/chaos-lane/pw.config.ts
```
