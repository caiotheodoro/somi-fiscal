# Somi Fiscal — complete execution report

Date: 2026-11-30  
Final repository head: [`44e401f6af1c22e8223ead36fc5add37bca52a32`](https://github.com/caiotheodoro/somi-fiscal/commit/44e401f6af1c22e8223ead36fc5add37bca52a32)  
Production: [https://somi-fiscal.vercel.app](https://somi-fiscal.vercel.app)  
Branch: `main` — local and `origin/main` are identical; working tree clean.

## 1. Executive summary

Somi Fiscal is now a public, zero-login, static-first production product for demonstrating the Brazilian indirect-tax transition from 2025 through 2033.

The final interface is no longer a dense dashboard. It is a timeline-first guided demo:

1. one synthetic operation at a time;
2. one tax year at a time;
3. a clean 2025→2033 year rail;
4. a large engine-calculated amount for the selected year;
5. a deterministic voice-guide script with visible voice-state animation;
6. a proof drawer containing formulas, citations, inputs, outputs, and coverage labels;
7. deeper evidence sections below the demo path.

The product still uses `contabench` as the only tax engine. The UI does not recompute statutory tax in TypeScript. Generated JSON artifacts are bundled and served statically, and the production artifact hashes match the committed manifest.

The canonical Avenza/Somi brand system was pulled from the `avenza-brand` repository on Caio's local Mac and reconciled into the product. The application now uses the canonical Somi React lockup, warm-paper palette, ink typography, hairlines, mark-only red behavior, and a footer signature of the form “Somi por Avenza”.

## 2. Final live state

| Item | Final value |
|---|---|
| Public URL | https://somi-fiscal.vercel.app |
| Repository | https://github.com/caiotheodoro/somi-fiscal |
| Final pushed commit | `44e401f6af1c22e8223ead36fc5add37bca52a32` |
| Product interface commit | `1a45c58af64f8ec8bc0722419bf3ecf5abdecae8` |
| Timeline implementation commit | `6148a05` |
| Docs/evidence freeze commit | `c602bcc` |
| Final sweep commit | `44e401f` |
| Tested production deployment | `dpl_Ai7Fu95GcynJgTNsxqJfSMz4EV3t` |
| Production access | HTTP 200, zero login |
| Production HTML sha256 at freeze | `a3015ad4a2ee6ca8df99834979908eab0d43cd0ad2571d36e39a15ba016e91c4` |
| Static export size on disk | about 1.9 MB |
| Build size | `/` 68.3 kB; first-load JS 171 kB |

Later documentation-only pushes may cause Vercel to create newer deployment URLs, but they serve the same application source and generated artifacts.

## 3. What was built

### 3.1 Original product floor

The original execution produced the core product:

- five synthetic preset operations;
- nine statutory eras per operation, 2025–2033;
- deterministic engine outputs generated from pinned `contabench`;
- proof steps with legal citations, formulas, inputs, outputs, and coverage scope;
- recorded model-vs-engine replay, explicitly not live inference;
- scoped Receita Federal evidence;
- hypothetical-only Scenario Lab;
- CSV export;
- static artifact manifest and hash verification;
- provenance and licensing documentation;
- CI and production deployment.

The original production floor was deployed publicly at zero-login Vercel URL `https://somi-fiscal.vercel.app`.

### 3.2 Evidence hardening pass

A second large shared-VM swarm hardened weak points found in the regrade:

- strict centavo accuracy made primary where available;
- prompt-material reproduction artifacts added;
- prompt hashes pinned in the manifest;
- legal/evidence wording tightened;
- model evidence explicitly labelled pilot-only and replay-only;
- estimated post-2026 rates clearly separated from arithmetic compared with Receita;
- dependency vulnerabilities cleared;
- accessibility regression coverage added;
- stale or legally risky presentation was corrected;
- production artifact verification expanded from five artifacts to seven.

### 3.3 Canonical Avenza/Somi rebrand

The correct brand source was eventually taken from Caio's local machine, not from stale copies on the VM:

- canonical source: `/Users/caiotheodoro/Documents/avenza/avenza-brand`;
- canonical commit inspected: `3f95714f95e39aa75db6c9c158767727cf2591dc`;
- official React source copied into `src/brand/somi/`;
- logo/icon files were found to match the already shipped SVG assets byte-for-byte;
- `docs/BRAND.md` and `public/brand/README.md` were corrected to identify the canonical source.

Applied brand behavior:

- warm paper background `#fffff5`;
- ink-oriented text and controls;
- red `#ff3333` only for the Somi mark in product UI;
- no decorative gradients, blobs, icon tiles, or SaaS-style theater;
- official vector lockup rather than typed text as a logo;
- footer signature uses the canonical Somi lockup plus Avenza letters only;
- Avenza dot mark is intentionally not used in the footer signature.

### 3.4 Timeline-first demo cockpit

The main simulator was rebuilt as `src/modules/timeline-cockpit/TimelineCockpit.tsx`.

Shipped behavior:

- operation selector for the five synthetic presets;
- factual operation strip: value, type, regime, ICMS;
- horizontal 2025–2033 year rail;
- selected-year panel with:
  - operation name and year;
  - era label;
  - date-base;
  - engine-calculated amount to collect;
  - delta versus baseline/prior period where applicable;
  - invoice total;
  - recoverable credit input;
  - tax composition bar;
  - coverage chips;
- proof drawer for the selected row;
- CSV export;
- deterministic guided tour;
- visible voice-state ring derived from the canonical Avenza voice geometry.

The guided tour is deliberately not represented as live AI. It is browser speech synthesis of a fixed artifact-derived script. The script explains, for each year:

- what changed;
- the amount calculated by the engine;
- the relevant coverage or estimation limitation.

### 3.5 Layout defect found and fixed

End-to-end visual testing found a real desktop defect: the year rail used a full-bleed `calc(50% - 50vw)` layout, which caused horizontal page overflow when the vertical scrollbar consumed viewport width.

Fix:

- commit `1a45c58` removed the negative viewport-width bleed;
- the rail now stays inside the page container;
- production checks confirmed `scrollWidth == clientWidth` at 390, 1280, and 1440 px;
- visible-Chrome verification confirmed no horizontal scrollbar.

### 3.6 XLSX writer committed but not exposed

A dependency-free XLSX writer and test suite were recovered from the earlier swarm output and committed in the final sweep:

- `src/modules/time-machine/xlsx.ts`;
- `tests/unit/xlsx.test.ts`;
- decision record: `validation/xlsx-decision.md`.

It is deliberately not exposed in the UI. The reason is not implementation failure: the missing bar is a manual open check in Excel, LibreOffice, Google Sheets, or Numbers. Until that happens, CSV remains the verified user-facing export.

## 4. Verification evidence

### 4.1 Final code and artifact state

| Check | Result |
|---|---|
| Git working tree | clean |
| Local `HEAD` vs `origin/main` | identical |
| TypeScript | pass |
| Unit tests | 617 passed across 16 files in the last full validation |
| Production E2E | 41 passed, 4 intentionally skipped |
| XLSX targeted tests | 13 passed |
| Release compliance | pass, 0 errors |
| Static fallback checks | pass with documented warnings |
| Dependency audit in prior hardened state | zero vulnerabilities with and without dev dependencies |
| Production artifact verification | PASS for all seven artifacts |
| Production access | HTTP 200, zero login |
| Production page errors | zero in scripted checks |
| Horizontal overflow | none at 390, 1280, or 1440 px |

The four skipped browser tests are intentional legacy/NF-e/security cases, not hidden failures.

### 4.2 Production artifact hashes

All seven artifacts match local files, manifest entries, and production:

| Artifact | SHA-256 |
|---|---|
| `artifact-manifest.json` | `ca015e69a3660c0951f7f725aa2d2c0053a776154d42fe117d77b40d11d1df19` |
| `duel-replay.json` | `b342e37acffa732449b77cef9b5a68ac6f8d4542cf272efbee1fa28f5abb82a8` |
| `eval-scorecard.json` | `de4262c00006c26c942d7f9283cb823f4ac99197c8a57bb4f5e03ccece89c38e` |
| `evidence.json` | `a7e1240eb52ec13217c9e9f907f96bb0c754978f61509d795005c6f3be5ef79e` |
| `presets.json` | `82d9d7c6c24a902ed89188fcd5825bc989dd2ee2700efe24bc62d5bc9958fc15` |
| `scenario-vectors.json` | `b6c820e9139fbc1dd11ef99b229cea90e837e43ad64ec9e6cb5209658cf71e97` |
| `prompt-materials.json` | `64dba5c283f201d80b24598ad648bcd718ee2263075a249a82c942d6d71faee8` |

### 4.3 Video evidence

Current timeline-interface evidence video:

- file: `/home/ubuntu/screencasts/rec-8aa5a74f-f1ec-46fa-b438-6f3631e99919/rec-8aa5a74f-f1ec-46fa-b438-6f3631e99919-edited.mp4`
- sha256: `46ddd58c281a3495348c028a37293b9906db634d29804f4f58bc06275eba7765`
- bytes: 26,537,466
- duration: 33.3 seconds
- flow: hero → guided tour start/stop → timeline progression → 2033 selection → proof drawer → footer signature
- result: passed; no new defects observed

The earlier three-minute narrated dashboard video is historical evidence only because it shows the superseded interface.

### 4.4 Voice validation limitation

The deterministic voice guide was validated visually and behaviorally. However, both headless and visible Linux Chrome exposed:

```text
speechSynthesis.getVoices().length = 0
```

Therefore audible speech could not be validated in the evidence environment. This is an environment/browser-voice limitation, not a contradiction in the implementation. In a normal browser with pt-BR voices available, the browser speaks the same fixed script locally.

## 5. Evidence boundaries preserved

These boundaries remain intentional and must not be blurred in copy or demo narration:

- `contabench` is the only tax engine.
- The UI consumes generated artifacts; it does not reimplement statutory calculation in TypeScript.
- The Receita receipt validates arithmetic given supplied rates only.
- It does not validate future rates as settled law, legacy ICMS/ISS/PIS/Cofins/IPI, credits, Simples, ISS situs/withholding, export treatment, or the art. 348 cash waiver.
- Post-2026 reference rates are estimated engine inputs.
- Imposto Seletivo preset rates are hypothetical.
- The model duel is recorded replay, not live inference.
- Scenario Lab is hypothetical cash-timing arithmetic only.
- Split payment may be described only within LC 214/2025 arts. 31–35 as gradual and dependent on joint CGIBS/Receita implementation acts.
- `net_cash_payable_brl` is presented as the engine-calculated amount to collect/debit without implying settled legal tax due beyond that scope.
- NF-e upload remains hidden.
- There is no live model/serverless duel.
- There is no user-facing XLSX export yet.

## 6. Swarm execution history

### 6.1 First maximum-width swarm

The first phase used a large shared-VM Ultra swarm with approximately 30 parallel implementation/research lanes, plus conferences, adversarial review, verification, and closure.

Outputs included:

- product shell and static deployment;
- generated contabench artifacts;
- proof/citation/coverage UI;
- replay duel;
- Scenario Lab;
- compliance gates;
- static fallback checks;
- chaos and golden-path E2E;
- deployment research and Vercel production;
- first freeze and submission package.

### 6.2 Regrade

The regrade found the product functional but not maximally rigorous. Overall grade at that point was B+.

Major issues identified:

- weak/contestable duel examples;
- insufficient prompt reproducibility;
- missing run dates;
- loose accuracy metric presentation;
- upstream `contabench` auditability limitation;
- dependency vulnerabilities;
- missing polished narrated video;
- missing accessibility/performance evidence;
- stale documentation and hygiene warnings.

### 6.3 Second hardening/rebrand swarm

A second shared-VM swarm addressed the regrade across evidence, legal, artifact, dependency, accessibility, performance, brand, video, and submission lanes.

The resulting integrated product commit was `8397585`, followed by docs-only freeze commits. Final evidence at that stage included:

- 617 unit tests;
- 42 E2E passed and 3 skipped before the later test-count change;
- 10/10 accessibility regression checks;
- zero dependency vulnerabilities;
- zero compliance errors;
- seven production artifact hashes matching.

### 6.4 Timeline redesign

The final user-directed redesign was implemented directly, tested locally and in production, visually inspected at desktop/mobile sizes, corrected for horizontal overflow, and frozen in documentation.

Relevant final commits:

| Commit | Purpose |
|---|---|
| `6148a05` | Rebuild demo as timeline-first voice-guided cockpit |
| `1a45c58` | Contain timeline rail inside page layout |
| `c602bcc` | Freeze timeline interface evidence |
| `44e401f` | Commit remaining swarm evidence and XLSX writer |

## 7. Important files

| Path | Purpose |
|---|---|
| `src/modules/timeline-cockpit/TimelineCockpit.tsx` | Main timeline-first guided demo |
| `src/modules/timeline-cockpit/TimelineCockpit.module.css` | Timeline cockpit layout and voice animation |
| `src/brand/somi/logo.tsx` | Canonical copied Somi React lockup/mark components |
| `src/brand/somi/dot-mark.tsx` | Canonical copied dot-mark component |
| `src/brand/somi/engine.ts` | Canonical copied state engine geometry/types |
| `src/components/core/ProductApp.tsx` | Product shell, hero, sections, footer signature |
| `src/app/globals.css` | Global Avenza/Somi warm-paper styling |
| `docs/BRAND.md` | Canonical brand interpretation and rules |
| `public/brand/README.md` | Public brand asset provenance |
| `submission/FREEZE.md` | Production freeze evidence |
| `submission/submission-draft.md` | Submission draft |
| `submission/verify_hashes.py` | Production artifact verification |
| `validation/final-measurements.json` | Machine-readable final measurements |
| `validation/xlsx-decision.md` | XLSX decision record |
| `swarm/wiki2/` | Second swarm evidence and orchestration reports |

## 8. Remaining gaps and next steps

### Priority 0 — required before public hackathon submission

1. **Fill operator-only submission fields**
   - hackathon/event name;
   - track;
   - deadline/form URL;
   - team name/members;
   - contact e-mail;
   - eligibility statement for pre-existing `contabench` code.

2. **Upload the video to a public host**
   - current local video is evidence, but the submission requires a public video URL;
   - decide whether to use the concise 33-second timeline video or record a longer narrated hackathon cut.

3. **Human tax/legal review**
   - no human tax professional reviewed the product;
   - this is especially important before judges interpret the legal/educational claims as authoritative.

4. **Resolve upstream `contabench` publication/licensing**
   - upstream is private and the pinned commit has no LICENSE;
   - either publish/license it or explicitly accept limited independent auditability as a submission weakness.

### Priority 1 — strong product improvements

5. **Validate audible voice in a real user browser**
   - test Chrome/Edge/Safari on macOS with system voices;
   - confirm pt-BR voice selection and intelligibility;
   - optionally expose a visible “voz indisponível neste navegador” fallback state if no voices exist.

6. **Manually open XLSX output**
   - generate a workbook;
   - open it in Excel, LibreOffice, Google Sheets, or Numbers;
   - if valid, wire the already committed writer into the UI and update the submission limitation.

7. **Record final narrated hackathon video**
   - the concise proof video is excellent evidence but short;
   - a final submission video should explain the problem, deterministic engine boundary, replay evidence, proof drawer, and limitations in about 2–3 minutes.

8. **Run a fresh full validation after any further UI change**
   - `npm run validate`;
   - `PLAYWRIGHT_CHROME_PATH=/home/ubuntu/.local/bin/google-chrome npm run test:e2e`;
   - `python3 submission/verify_hashes.py` after deployment.

### Priority 2 — optional/cut scope

9. **NF-e upload**
   - deliberately hidden;
   - requires the full parser/security Layer-1 bar before exposure.

10. **Live or serverless duel**
    - deliberately cut;
    - replay remains the honest evidence boundary.

11. **WCAG certification / human screen-reader review**
    - current accessibility evidence is programmatic, not certification.

12. **Real-device and Brazil-vantage performance measurements**
    - current performance evidence is limited; no Lighthouse or real-device claim is made.

## 9. Recommended immediate sequence

1. Open the live production URL and test the guided tour in Caio's own browser, especially voice output.
2. Decide whether the final hackathon video should be:
   - concise product proof, or
   - longer narrated explanation.
3. Upload the selected video publicly.
4. Fill the operator-only submission fields.
5. Have a tax/legal reviewer inspect the copy and one or two proof rows.
6. Decide whether to publish/license `contabench`.
7. If desired, manually validate XLSX and expose it as a secondary export.

## 10. Bottom line

The implementation work requested in this session is complete and pushed. Production is live, clean, evidence-preserving, timeline-first, and canonically branded. The remaining work is mostly operator decision-making and external validation, not core engineering.
