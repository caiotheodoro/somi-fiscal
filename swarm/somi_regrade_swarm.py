import asyncio
import json
import os

REPO = "/home/ubuntu/repos/somi-fiscal"
CONTABENCH = "/home/ubuntu/repos/contabench"
WIKI = REPO + "/swarm/wiki2"
BRAND = REPO + "/swarm/brand"
os.makedirs(WIKI, exist_ok=True)

TEAM_SCHEMA = {
    "type": "object",
    "properties": {
        "status": {"type": "string"},
        "team": {"type": "string"},
        "summary": {"type": "string"},
        "report_path": {"type": "string"},
        "files_written": {"type": "array", "items": {"type": "string"}},
        "verified_facts": {"type": "array", "items": {"type": "string"}},
        "dead_ends": {"type": "array", "items": {"type": "string"}},
        "recommendations": {"type": "array", "items": {"type": "string"}},
    },
    "required": ["status", "team", "summary", "report_path", "files_written", "verified_facts", "dead_ends", "recommendations"],
}

FINAL_SCHEMA = {
    "type": "object",
    "properties": {
        "status": {"type": "string"},
        "summary": {"type": "string"},
        "report_path": {"type": "string"},
        "executive_answer": {"type": "string"},
        "strongest_counterargument": {"type": "string"},
        "verified_claims": {"type": "array", "items": {"type": "string"}},
        "rejected_ideas": {"type": "array", "items": {"type": "string"}},
        "operator_decisions": {"type": "array", "items": {"type": "string"}},
    },
    "required": ["status", "summary", "report_path", "executive_answer", "strongest_counterargument", "verified_claims", "rejected_ideas", "operator_decisions"],
}

COMMON = f"""You are one lane in a shared-VM Ultra swarm performing the second, adversarial regrade-driven hardening and Avenza rebrand of Somi Fiscal.
The user explicitly asked: "proceed to all of them, in a swarm" and originally invoked shared-vm-ultra-swarm with maximum concurrent Ultra workers. You are therefore running on the orchestrator VM with shared filesystem access.
Repository: {REPO}. Upstream deterministic tax engine: {CONTABENCH}.
Correct Avenza/Somi brand guidance copied from the user's own computer is at {BRAND}/guide. Somi LP reusable source is at {BRAND}/somi-lp/src. Official Somi SVG/icons/tokens are at {BRAND}/assets/somi. Treat those as authoritative, not the older Avenza repos on the VM.
Baseline regrade: {WIKI}/regrade-baseline.md. Orchestrator state: {WIKI}/orchestrator-state.md.

Hard safety rules:
- Modify production files only inside your assigned writable ownership. Do not touch any other lane's files.
- Do not switch git branches, commit, push, kill processes, restart servers, delete files, read secrets, access the user's local machine, or modify /home/ubuntu/repos/contabench unless your lane explicitly says so.
- Do not run npm install. Package/dependency work belongs only to dependency-upgrade.
- Write a concise evidence-dense report to {WIKI}/<team>.md even when your main output is code. Separate verified facts, inferences, dead ends, measurements, and integration risks.
- Do not fabricate legal, performance, benchmark, accessibility, or video claims. If not measured or verified, say unavailable/unverified.
- contabench is the only tax engine. No second production tax engine. Static artifacts are the floor. No live model implication. No split-payment-as-in-force claim. No exact post-2026 rates as settled law. No hidden fallback.
- Current public artifact hashes and production evidence matter; if you regenerate artifacts, use `/home/ubuntu/repos/contabench/.venv/bin/python scripts/export_static_data.py` from the repo root, never system python.

Brand direction distilled from the correct local guide:
- Somi product mark: five dots forming + on Avenza's leaning grid; red #ff3333 is the mark only in product UI.
- Core editorial palette: paper #fffff5, ink #111111, warm hairlines; product cockpit uses warm retinted Lime: page #fffff5, surface #f8f8ea, surface-2 #f0f0e0, surface-3 #e7e7d5, fg #18201c, fg-2 #45463f, fg-3 #62635a, line #e3e3d2, line-strong #84857a, graphite/ink CTA #1d2521.
- Satoshi across wordmark/product UI when licensed assets are available; tabular numerals for money; pt-BR voice is plain and exact, no exclamation marks, no AI hype, no generic SaaS filler.
- Dense, quiet, legible working tool for accountants; sentence case; no decorative gradients, blobs, icon tiles, stat-card theater, scroll reveals, or unsupported urgency.
- Reuse somi-lp composition only when it serves the evidence-first product: strong editorial hierarchy, hairline structure, warm paper, precise monospace identifiers/hashes, living work surface ideas only if they do not distract from tax evidence.
"""

IMPLEMENTATION_LANES = [
    ("artifact-eval-upgrade", "implementation", "Own scripts/export_static_data.py and public/data/*.json only. Fix the regrade P0 evidence issues in generated artifacts: curate or annotate legally contestable duel examples (especially LC214 art47 credit-pooling rows, dev_T6_0002/0005/0008, and zero-value TRAJ export rows); expose strict centavo_accuracy as primary and exact_accuracy only as a labelled looser tolerance if truly defined; include model run dates if recoverable; include enough exact prompt/oracle-statute material to reproduce prompt hashes or stop presenting hashes as reproducible; preserve upstream receipt caveats. Inspect raw files under /home/ubuntu/repos/contabench/results/llm_runs and summaries. Regenerate artifacts with the contabench venv Python and report hashes. Do not fake unavailable metadata.", "scripts/export_static_data.py and public/data/*.json"),
    ("model-provenance-research", "research", "Inspect contabench results/llm_runs raw JSONL, usage JSONL, summaries, prompts/cache code. Write evals/model-run-provenance.md documenting exact run dates/timestamps, model identifiers, prompt construction, oracle-statute prompt availability, finish reasons/token cutoffs, exact accuracy semantics, and what is not reproducible. This is support evidence for artifact-eval-upgrade and must distinguish verified facts from inference.", "evals/model-run-provenance.md"),
    ("legal-credit-review", "research", "Perform primary-source legal review of LC 214/2025 arts. 31-35, 47-48 and transition/credit-pooling/export/zero-value issues relevant to the current duel examples. Use authoritative sources if available. Write validation/legal-credit-review.md with exact annotation language in Portuguese that is legally safe without overstating certainty. Include what a human lawyer would still need to review.", "validation/legal-credit-review.md"),
    ("duel-ui-upgrade", "implementation", "Own src/modules/duel/** only. Upgrade duel replay UI for curated evidence: strict metric first, tolerance labelled, prompt/date/raw-output provenance visible, legal-contestability annotations when present in artifact fields, no implication of live model or universal legal truth. Keep it static/replay-first and aligned with the Somi/Avenza brand direction.", "src/modules/duel/**"),
    ("dependency-upgrade", "implementation", "Own package.json and package-lock.json only, plus package-lock-related unavoidable config if absolutely needed. Clear npm audit production advisories and as many dev advisories as practical by upgrading Next/Vitest/Playwright or transitive pins. Do not downgrade functionality. Run npm install if needed because this lane owns dependency state, then npm run validate or the fastest meaningful subset. Report exact audit before/after and any unfixable advisories.", "package.json and package-lock.json"),
    ("performance-measurement", "research", "Measure production performance honestly. Write validation/performance-final.md. Measure cold/warm latency of https://somi-fiscal.vercel.app with repeatable curl/browser or Lighthouse if available; include methodology, sample sizes, percentiles or clear simple ranges, cache status, and limits. If Lighthouse cannot run, say so. Also measure static payload budgets. Do not edit product code.", "validation/performance-final.md"),
    ("accessibility-audit", "implementation", "Own validation/accessibility-final.md and tests/e2e/accessibility.spec.ts only. Audit production or local static app for WCAG/keyboard/screen-reader basics using available browser automation. Add an e2e accessibility smoke test if feasible without new dependencies. Report concrete violations and exact fixes; do not claim full WCAG certification.", "validation/accessibility-final.md and tests/e2e/accessibility.spec.ts"),
    ("scenario-rounding", "implementation", "Own src/modules/scenario-lab/** only. Make the deliberate half-even/half-up tie and rounding-mode limitations visible in the Scenario Lab wherever relevant, without implying legal tax owed. Cross-check arithmetic independently and keep Scenario Lab hypothetical/default-off. Align visual styling with brand direction but prioritize truth.", "src/modules/scenario-lab/**"),
    ("nfe-completion", "implementation", "Own src/modules/nfe/** and tests/unit/nfe.test.ts only. Finish NF-e parser/security gaps if feasible: DTD/entity/XXE rejection, malformed/oversize handling, namespace robustness, CPF/CNPJ masking, no raw XML exfiltration, deterministic fixtures/tests. Do not integrate into ProductApp; report whether it is green enough to enable and exact remaining gaps.", "src/modules/nfe/** and tests/unit/nfe.test.ts"),
    ("xlsx-decision", "research", "Assess whether xlsx export is genuinely cheap/safe without dependency or license/security regressions. Write validation/xlsx-decision.md. If a minimal deterministic writer is truly cheap, implement it only under src/modules/time-machine/xlsx.ts plus tests/unit/xlsx.test.ts; otherwise recommend a deliberate cut with rationale.", "validation/xlsx-decision.md plus optional xlsx files"),
    ("serverless-decision", "research", "Assess serverless/live-ish duel enhancement against the static-first contract. Write validation/serverless-decision.md. Recommend ship/cut precisely; do not implement serverless code unless it can remain optional and not compromise static zero-login floor.", "validation/serverless-decision.md"),
    ("submission-completion", "implementation", "Own submission/** only. Update submission materials after reading regrade and wiki. Fill all verifiable fields; explicitly mark unknown hackathon/event/team/contact fields as operator-required rather than inventing them. Incorporate new evidence hashes only if artifact lane has already reported them; otherwise leave a clearly marked integrator TODO.", "submission/**"),
    ("video-production", "implementation", "Own docs/video/final-assets/** and external scratch /home/ubuntu/somi-video2 only. Produce the best truthful final hackathon video assets possible: updated shot list/captions/narration text; if TTS/video generation tools exist locally or in the environment, create a narrated product-led screen video using the frozen production app; otherwise produce a precise operator-recordable asset package and state the blocker. Follow user preference: literal professional product-led look, real UI, calm pacing, no montage spectacle.", "docs/video/final-assets/** and /home/ubuntu/somi-video2"),
    ("hygiene-docs", "implementation", "Own docs/video/script-a.md, docs/video/script-b.md, docs/video/script-c.md, docs/video/storyboard.md, README.md, and validation/docs hygiene reports only. Remove/archive stale exploratory scripts or mark them superseded, remove machine-local paths from README, reduce compliance warnings without deleting evidence. Do not rewrite core submission or product copy outside those files.", "listed docs/README paths"),
    ("contabench-license", "research", "Inspect /home/ubuntu/repos/contabench git status, remotes, license situation, and whether the integration/user can add a LICENSE. You may edit only LICENSE, NOTICE, DATA_SOURCES.md provenance notes in that upstream repo if clearly safe, but do not commit/push and do not make the private repo public. Write validation/contabench-auditability.md in somi-fiscal with exact options and least irreversible recommendation. Treat publication as operator-visible decision despite the user's broad autonomy because it exposes private code.", "validation/contabench-auditability.md and limited upstream working-tree edits only"),
]

BRAND_LANES = [
    ("avenza-brand-analysis", "research", "Read the correct guide in swarm/brand/guide and somi-lp source in swarm/brand/somi-lp/src. Write docs/BRAND.md plus wiki report: exact product rebrand rules, what to reuse/reject from somi-lp, typography/license caveat, layout/copy/motion/accessibility guidance for this evidence-first app. Do not edit product code.", "docs/BRAND.md"),
    ("core-rebrand", "implementation", "Own src/components/core/ProductApp.tsx, src/app/globals.css, src/app/layout.tsx, src/app/icon.svg only. Apply the correct Somi/Avenza rebrand to the whole shell: warm paper, correct Somi mark/assets if license-safe, Satoshi or licensed fallback, graphite CTA, hairlines, dense accountant-tool hierarchy, sentence case, no hype, no stat-card theater. Also fix shell evidence copy: centavo accuracy primary, debits/credits labels, no unsupported AI-explains claim. Keep all functionality/selectors testable and responsive.", "src/components/core/ProductApp.tsx, src/app/globals.css, src/app/layout.tsx, src/app/icon.svg"),
    ("time-machine-rebrand", "implementation", "Own src/modules/time-machine/** only. Rebrand and sharpen Time Machine using correct Avenza/Somi guide: dense readable comparison table, clear proof/coverage hierarchy, warm product palette, tabular amounts, mobile structure, no unsupported legal copy. Preserve functionality and artifact-derived rendering.", "src/modules/time-machine/**"),
    ("proof-scenario-rebrand", "implementation", "Own src/modules/proof-dag/** and src/modules/scenario-lab/** only. Rebrand/sharpen proof explorer and Scenario Lab with correct visual hierarchy and explicit hypothetical/rounding caveats. Do not alter arithmetic semantics. Preserve test selectors where possible.", "src/modules/proof-dag/** and src/modules/scenario-lab/**"),
    ("duel-brand-polish", "implementation", "Own src/modules/duel/** only. After duel-ui-upgrade has completed in the earlier wave, polish visual/copy integration into Avenza/Somi system without weakening evidence provenance. Preserve raw outputs, citations, dates, caveats, and replay-first framing.", "src/modules/duel/**"),
    ("brand-asset-integration", "implementation", "Own public/brand/** only. Copy only necessary Somi SVG/icons/tokens from swarm/brand/assets/somi into public/brand with a small provenance/README file. Do not copy large unused PNGs. Report license caveats exactly.", "public/brand/**"),
]

CONFERENCES = [
    ("conf-evidence", "Read all wiki2 reports. Reconcile artifact/model/legal evidence findings into exact integration instructions and remaining P0 truth risks. Write wiki2/conf-evidence.md."),
    ("conf-brand", "Read all wiki2 reports and inspect current working tree. Reconcile the Avenza/Somi visual implementation against the correct guide, identifying anti-patterns still present and exact minimal corrections. Write wiki2/conf-brand.md."),
    ("conf-scope", "Read all wiki2 reports. Decide ship/cut/defer for NF-e, xlsx, serverless/live duel, video, submission blanks, contabench auditability. Write wiki2/conf-scope.md."),
]


def team_prompt(team, kind, mandate, ownership):
    return COMMON + f"""
Team label: {team}
Lane kind: {kind}
Writable ownership: {ownership}
Mandate:
{mandate}

Completion requirements:
- Stay strictly inside writable ownership plus {WIKI}/{team}.md.
- Use exact file paths, hashes, measurements, and source citations where relevant.
- Do not overclaim. Unknown stays unknown.
- Return concise structured arrays; detail belongs in the Markdown report.
"""


async def one(team, kind, mandate, ownership, phase):
    try:
        return await agent(
            team_prompt(team, kind, mandate, ownership),
            phase=phase,
            schema=TEAM_SCHEMA,
            label=team,
            mode="ultra",
            vm_mode="shared",  # user explicitly invoked shared-vm-ultra-swarm and asked for a swarm/maximum concurrent workers
            soft_time_limit_minutes=50,
        )
    except Exception as e:
        log(f"{team} failed: {type(e).__name__}: {e}")
        return {"status": "failed", "team": team, "summary": str(e), "report_path": "", "files_written": [], "verified_facts": [], "dead_ends": [], "recommendations": []}


async def conference(label, mandate):
    try:
        return await agent(
            COMMON + f"\nConference: {label}\n{mandate}\n",
            phase="conference",
            schema=TEAM_SCHEMA,
            label=label,
            mode="ultra",
            vm_mode="shared",  # user explicitly invoked shared-vm-ultra-swarm and asked for a swarm/maximum concurrent workers
            soft_time_limit_minutes=35,
        )
    except Exception as e:
        log(f"{label} failed: {type(e).__name__}: {e}")
        return {"status": "failed", "team": label, "summary": str(e), "report_path": "", "files_written": [], "verified_facts": [], "dead_ends": [], "recommendations": []}


async def final_agent(label, mandate):
    return await agent(
        COMMON + f"\n{mandate}\nRead relevant wiki2 reports and inspect the working tree. Write the final report to {WIKI}/{label}.md.\n",
        phase="closure",
        schema=FINAL_SCHEMA,
        label=label,
        mode="ultra",
        vm_mode="shared",  # user explicitly invoked shared-vm-ultra-swarm and asked for a swarm/maximum concurrent workers
        soft_time_limit_minutes=45,
    )


async def batch(items, phase):
    results = []
    for i in range(0, len(items), 12):
        chunk = items[i:i + 12]
        log(f"{phase} batch {i // 12 + 1} launching size {len(chunk)}")
        results += await parallel([
            (lambda x=x: one(x[0], x[1], x[2], x[3], phase)) for x in chunk
        ])
    return results


async def main():
    await register_workflow({
        "name": "somi-regrade-avenza-swarm",
        "description": "Adversarial P0-P2 evidence hardening and correct Avenza/Somi rebrand using shared-VM Ultra lanes",
        "soft_time_limit_minutes": 50,
        "subscribe": "refresh",
        "phases": [
            {"title": "implementation", "detail": "P0/P1/P2 evidence, security, dependency, measurement, and asset lanes", "count": len(IMPLEMENTATION_LANES), "labels": [x[0] for x in IMPLEMENTATION_LANES]},
            {"title": "brand", "detail": "correct Avenza/Somi visual and copy rebrand lanes", "count": len(BRAND_LANES), "labels": [x[0] for x in BRAND_LANES]},
            {"title": "conference", "detail": "cross-lane evidence/brand/scope reconciliation", "count": len(CONFERENCES), "labels": [x[0] for x in CONFERENCES]},
            {"title": "closure", "detail": "independent verification and adversarial closure", "count": 2, "labels": ["final-verifier", "final-closure"]},
        ],
    })
    impl = await batch(IMPLEMENTATION_LANES, "implementation")
    log("implementation complete " + json.dumps({"ok": sum(x["status"] != "failed" for x in impl), "failed": sum(x["status"] == "failed" for x in impl)}))
    brand = await batch(BRAND_LANES, "brand")
    log("brand complete " + json.dumps({"ok": sum(x["status"] != "failed" for x in brand), "failed": sum(x["status"] == "failed" for x in brand)}))
    conf = await parallel([(lambda x=x: conference(x[0], x[1])) for x in CONFERENCES])
    log("conference complete " + json.dumps({"ok": sum(x["status"] != "failed" for x in conf), "failed": sum(x["status"] == "failed" for x in conf)}))
    verifier = await final_agent("final-verifier", "Independently verify all outputs against the baseline regrade, correct Avenza/Somi guide, artifact contracts, and actual working tree. Produce the exact remaining integration checklist and flag any lane output that is false, unverified, or unsafe.")
    closure = await final_agent("final-closure", "Adversarial closure: try to kill the reworked product. If it survives, produce simplest correct integration path, strongest counterargument, operator-only decisions, cut list, and exact final verification commands.")
    log("final closure " + json.dumps({
        "summary": closure.get("summary", ""),
        "report_path": closure.get("report_path", ""),
        "executive_answer": closure.get("executive_answer", "")[:1600],
        "counterargument": closure.get("strongest_counterargument", "")[:1200],
    }, sort_keys=True))

asyncio.run(main())
