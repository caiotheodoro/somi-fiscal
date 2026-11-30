# Final freeze evidence — Somi Fiscal

Frozen at 2026-11-30 08:03 UTC.

## Deployment

| Item | Value |
|---|---|
| Public production URL | https://somi-fiscal.vercel.app |
| Production access | HTTP 200, zero login |
| Vercel project | `caiotheodoros-projects/somi-fiscal` |
| Production deployment | `dpl_28ugLHTfu5aTL4Cqb12J8cxgnSDe` |
| Deployment URL | `https://somi-fiscal-3ohfuhpmp-caiotheodoros-projects.vercel.app` |
| Deployed product commit | `01c5491d483c0cd045873a33ad36425d4edec622` |
| GitHub CI on deployed commit | success (`ci` run 46378001773) |

The generated Vercel deployment URL may be protected by Vercel authentication; judges should use only the production alias `https://somi-fiscal.vercel.app`, which is public.

## Verification at freeze

| Check | Result |
|---|---|
| TypeScript | pass |
| Unit tests | 559 passed across 14 files |
| Static production build | pass; `/` 46.9 kB, first load 150 kB |
| End-to-end golden path + chaos | 32 passed, 3 intentionally skipped |
| Static fallback checks | 14 pass, 2 warnings, 0 failures |
| Release compliance | pass, 0 errors; warnings confined mostly to research/test/video documents and documented upstream licence status |
| Swarm closure | pass with residual limitations documented in `swarm/wiki/final-closure.md` |

The three skipped browser tests are NF-e upload/security tests. NF-e upload is intentionally hidden from production because the full Layer-1 parser/security bar was not met.

## Static artifact hashes

| Artifact | SHA-256 |
|---|---|
| `public/data/presets.json` | `82d9d7c6c24a902ed89188fcd5825bc989dd2ee2700efe24bc62d5bc9958fc15` |
| `public/data/evidence.json` | `a7e1240eb52ec13217c9e9f907f96bb0c754978f61509d795005c6f3be5ef79e` |
| `public/data/eval-scorecard.json` | `ac719566263bd12015f6cd75be674462c59bee22833a5b52b8214e56b83a54ab` |
| `public/data/duel-replay.json` | `ac18257dc5fdc98dbbb5a19bbb0fd7ad271ded6770708f2dd7d1f3fd922a6e3e` |
| `public/data/scenario-vectors.json` | `b6c820e9139fbc1dd11ef99b229cea90e837e43ad64ec9e6cb5209658cf71e97` |

## Evidence boundaries retained at freeze

- contabench is the only tax engine.
- RFB receipt: 10,000 vectors, 9,897 compared, 103 rejected by input rules, 0 discrepancies in `vBC`, `vIS`, `vCBS`, `vIBS`, `pRedAliq`; negative control 11/986.
- RFB receipt validates arithmetic given supplied rates only. It does not validate future rates, legacy taxes, credits, Simples, ISS situs/withholding, export treatment or the art. 348 cash waiver.
- Post-2026 rates are estimated engine inputs. Imposto Seletivo preset rates are hypothetical.
- Duel evidence is real recorded replay, not live inference and not confirmatory benchmark evidence.
- Scenario Lab is hypothetical cash-timing arithmetic only.
- `net_cash_payable_brl` is labelled as gross debit without credits.
- Known engine presentation caveats are labelled in the UI: IPI proof-node gap on `industria-moveis` 2025/2026 and R$ 0.01 independently-rounded total mismatch on `bebida-acucarada` 2025/2026.
- Upstream contabench is private and the pinned commit has no LICENSE; redistribution permission and audit hashes are documented in `PROVENANCE.md`.

## Freeze-note commit semantics

This file is documentation-only. The validated product commit is `01c5491d483c0cd045873a33ad36425d4edec622`. Committing this freeze note is documentation-only and does not change product code or generated artifacts; any later Vercel deployment of that documentation commit serves the same application source and generated data artifacts.
