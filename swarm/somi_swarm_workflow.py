import asyncio
import json
import os

REPO = "/home/ubuntu/repos/somi-fiscal"
CONTABENCH = "/home/ubuntu/repos/contabench"
WIKI = REPO + "/swarm/wiki"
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

COMMON = f"""You are one lane in a 30-lane shared-VM Ultra swarm building Somi Fiscal.
You are running on the orchestrator machine because the user explicitly authorized shared-VM agents and maximum concurrent Ultra workers.
The user said: "use the maximum possible amount of ultra concurrent workers. create anything you need autonomously. youre allowed to bypass everything. run everything on the cloud. use maximum compute you have available."
Repository: {REPO}. Upstream engine repo: {CONTABENCH}.
You may modify the production repository ONLY inside your assigned writable ownership. Do not modify package.json, package-lock.json, contracts/**, src/app/**, src/lib/**, public/data/*.json, or any other lane's files.
Do not switch git branches, commit, push, kill processes, restart servers, delete files, read secrets, or access unrelated private files.
Do not run npm install. Node dependencies are being installed centrally. Prefer static inspection and small targeted tests that do not mutate shared state.
Write a concise but evidence-dense Markdown report to {WIKI}/<team>.md even when your main output is code. Separate verified facts, conjectures, dead ends, measurements, and integration risks.
Hard legal/product boundaries: contabench is the only tax engine; no second production tax engine; no universal Jan 1 split-payment countdown; no interception-as-fact; no 75%-per-invoice penalty claim; no exact future rates as settled; no fabricated metrics.
Static generated artifacts already exist under public/data: presets.json, evidence.json, eval-scorecard.json, duel-replay.json, scenario-vectors.json. Inspect them before depending on their shape.
TypeScript path alias: @/lib/* maps to src/lib/*.
"""

LANES = [
    ("legal-lc214-primary", "research", "Read primary-source legal material available locally or from public web sources. Verify exact claims about EC 132/2023, LC 214/2025 transition years, CBS substitution of PIS/Cofins, 2026 test year, and post-2026 rate uncertainty. Write docs/legal/lc214-primary.md plus wiki report.", "docs/legal/lc214-primary.md"),
    ("legal-split-payment", "research", "Verify split-payment framing in LC 214/2025 arts. 31-35 and implementation dependence/graduality. Produce claim-safe copy in Portuguese and English. Write docs/legal/split-payment.md plus wiki report.", "docs/legal/split-payment.md"),
    ("legal-copy-matrix", "research", "Build a claim/evidence matrix for every legal or numeric claim planned in README and UI copy. Identify forbidden or unsupported claims. Write docs/legal/claim-matrix.md plus wiki report.", "docs/legal/claim-matrix.md"),
    ("rfb-receipt-verifier", "research", "Audit contabench/data/manifests/rfb_diff_fuzz_receipt.json and related validators. Explain exactly what the receipt proves and does not prove. Reproduce hashes/metadata where possible. Write validation/rfb-receipt-review.md plus wiki report.", "validation/rfb-receipt-review.md"),
    ("contabench-evidence-auditor", "research", "Audit the contabench engine provenance, vendored files in engine/contabench_vendored, and generated public/data artifacts. Verify artifact hashes and whether UI-visible evidence follows source. Write validation/evidence-audit.md plus wiki report.", "validation/evidence-audit.md"),
    ("eval-artifact-curator", "research", "Inspect raw model JSONL and summary artifacts in contabench/results/llm_runs. Curate a truthful concise interpretation for judges, including weak/strong rows and token-budget caveats. Write evals/README.md and evals/curation-notes.md plus wiki report.", "evals/curation-notes.md"),
    ("security-xml-threatmodel", "research", "Produce a concrete NF-e browser parser threat model: XXE, DTD, entity expansion, oversized XML, malformed XML, CPF/CNPJ leakage, raw XML model prohibition. Write validation/nfe-threat-model.md plus wiki report.", "validation/nfe-threat-model.md"),
    ("deployment-vercel-research", "research", "Determine the simplest zero-login production deployment path for a Next.js static-first app on Vercel from this repo, including fallback if Python serverless is unavailable. Write validation/deployment-notes.md plus wiki report.", "validation/deployment-notes.md"),
    ("ux-tax-product-research", "research", "Research/derive judge-critical UX for a tax-transition evidence product. Recommend the simplest information hierarchy and mobile layout. No code. Write validation/ux-evidence-review.md plus wiki report.", "validation/ux-evidence-review.md"),
    ("adversarial-deletion", "research", "Try to kill this plan. Identify what should be deleted or hidden first, strongest factual risks, and where swarm output could fabricate confidence. Write validation/adversarial-deletion.md plus wiki report.", "validation/adversarial-deletion.md"),
    ("time-machine-ui", "implementation", "Implement the Time Machine module inside src/modules/time-machine only: preset/year selection, comparison table, statutory era narrative, proof panel integration points, CSV export helper. Use existing types in src/lib/types.ts and data in src/lib/data.ts. Do not edit app shell. Write polished production-ready React/TypeScript components.", "src/modules/time-machine"),
    ("proof-dag-ui", "implementation", "Implement an interactive Proof-DAG explorer inside src/modules/proof-dag only. Inputs: proof steps and coverage labels. Show citations, formulas, inputs, outputs, dependency ordering; accessible and responsive. No fake data. Do not edit app shell.", "src/modules/proof-dag"),
    ("duel-ui", "implementation", "Implement replay-first model-vs-engine duel components inside src/modules/duel only. Use DuelReplay types. Show engine truth, closed-book prediction, oracle-statute prediction, exact error, raw output expander, prompt hash, and caveat that these are recorded dev pilot runs. Do not edit app shell.", "src/modules/duel"),
    ("scenario-lab-ui", "implementation", "Implement Scenario Lab UI inside src/modules/scenario-lab only, using scenarioMath.ts. It must be default-off/clearly hypothetical: settlement lag, withholding percentage, credit recovery lag; cash timing not legal tax owed. Include exact disclaimer copy. Do not edit app shell.", "src/modules/scenario-lab"),
    ("nfe-parser", "implementation", "Implement browser-first NF-e XML utilities inside src/modules/nfe only plus tests/fixtures if within that path. Reject DTD/entity/XXE, enforce size limits, parse only extraction fields, mask CPF/CNPJ, and never send raw XML anywhere. TypeScript/DOMParser-compatible with defensive regex fallback for tests if needed.", "src/modules/nfe"),
    ("design-system", "implementation", "Create a professional restrained fiscal-tech design system inside src/modules/design only: tokens.css, component guidance, accessible colors, typography using system/open fonts, responsive spacing. Do not edit global app files.", "src/modules/design"),
    ("evidence-ui", "implementation", "Create reusable evidence/coverage components inside src/components/evidence only: coverage badge, artifact hash/details, RFB receipt summary card, measurement caveat cards. Use types from src/lib. Do not edit app shell.", "src/components/evidence"),
    ("export-utils", "implementation", "Implement CSV export and download utilities inside src/lib/export only if that directory is yours; otherwise create src/modules/time-machine/exportUtils.ts. No dependencies. Handle BOM/Excel pt-BR escaping and deterministic serialization.", "src/lib/export or src/modules/time-machine/exportUtils.ts"),
    ("scenario-independent-check", "implementation", "Independently verify scenario cash-timing arithmetic against public/data/scenario-vectors.json. Write tests/unit/scenarioMath.test.ts and validation/scenario-crosscheck.md. You own those two paths only.", "tests/unit/scenarioMath.test.ts"),
    ("artifact-schema-tests", "implementation", "Write schema/consistency tests for public/data artifacts in tests/unit/artifactSchemas.test.ts. Validate required keys, year coverage, proof citations, replay examples, scorecard rows, and hashes where practical. Own only that file plus wiki report.", "tests/unit/artifactSchemas.test.ts"),
    ("nfe-tests", "implementation", "Write extensive NF-e parser tests in tests/unit/nfe.test.ts using the implementation in src/modules/nfe if present; if not, write the tests against the interface documented in validation/nfe-threat-model.md and mark integration needs. Include XXE/entity/DTD/malformed/oversize/masking cases. Own only that file.", "tests/unit/nfe.test.ts"),
    ("e2e-golden-path", "implementation", "Write Playwright golden-path tests in tests/e2e/golden-path.spec.ts only. Cover zero-login load, preset selection, year slider, proof visibility, duel replay, export control, scenario disclaimer if visible. Do not edit app shell.", "tests/e2e/golden-path.spec.ts"),
    ("e2e-chaos", "implementation", "Write Playwright chaos/resilience tests in tests/e2e/chaos.spec.ts only: offline/data failure fallback, malformed XML paste/upload if UI exists, mobile viewport, no uncaught console errors. Do not edit app shell.", "tests/e2e/chaos.spec.ts"),
    ("compliance-gates", "implementation", "Implement compliance/provenance checking scripts inside scripts/compliance only: scan for secrets, private marks, forbidden legal claims, handwritten suspicious numbers in product copy, missing license/provenance references. Use Python stdlib or Node already available. Own scripts/compliance/**.", "scripts/compliance"),
    ("video-script-a", "implementation", "Write legal-safe video script variant A (tax-transition clarity) in docs/video/script-a.md. Portuguese narration, exact timestamps, screen directions, no unsupported claims. Also produce caption/title-card copy.", "docs/video/script-a.md"),
    ("video-script-b", "implementation", "Write narrative video script variant B (AI explains; deterministic engine calculates) in docs/video/script-b.md. Portuguese narration, exact timestamps, product-led not playful. No unsupported claims.", "docs/video/script-b.md"),
    ("video-script-c", "implementation", "Write technical video script variant C plus storyboard/shot list in docs/video/script-c.md and docs/video/storyboard.md. Focus deterministic oracle/proof/RFB evidence/replay. Use only verified artifacts.", "docs/video"),
    ("submission-narrative", "implementation", "Draft hackathon submission materials in submission/submission-draft.md: concise problem, solution, architecture, evidence, limitations, track fit, links placeholders. No fabricated metrics. Own submission/** only.", "submission/submission-draft.md"),
    ("accessibility-polish", "implementation", "Audit planned component structure and write accessibility implementation guidance plus reusable components inside src/components/a11y only. Focus keyboard, contrast, labels, reduced motion, Portuguese language semantics.", "src/components/a11y"),
    ("performance-static-fallback", "implementation", "Design static-first fallback and performance verification. Write validation/performance-plan.md plus scripts/compliance/static_fallback_check.py if useful. No edits outside those paths.", "validation/performance-plan.md"),
]

CONFERENCES = [
    ("conf-architecture", "Read all wiki reports. Reconcile implementation and architecture evidence into the simplest integration design. Identify file/interface mismatches and exact fixes the integrator must make."),
    ("conf-legal-evidence", "Read all wiki reports. Reconcile legal, RFB, evidence, and eval interpretations. Produce final allowed/forbidden copy rules."),
    ("conf-adversarial", "Read all wiki reports. Attack the integrated product thesis, expose overclaims or fragile lanes, and produce a cut list ordered by risk."),
]


def team_prompt(team, kind, mandate, ownership):
    return COMMON + f"""
Team label: {team}
Lane kind: {kind}
Writable ownership: {ownership}
Mandate:
{mandate}

Completion requirements:
- Stay strictly inside writable ownership for production files, plus {WIKI}/{team}.md.
- Cite exact file paths and artifact hashes when making evidence claims.
- If you cannot verify something, label it unverified rather than filling gaps.
- Return concise structured arrays; put detail in the Markdown report.
"""


async def one(team, kind, mandate, ownership, phase="wave0"):
    try:
        return await agent(
            team_prompt(team, kind, mandate, ownership),
            phase=phase,
            schema=TEAM_SCHEMA,
            label=team,
            mode="ultra",
            vm_mode="shared",  # user explicitly authorized shared-VM agents and maximum concurrent Ultra workers
            soft_time_limit_minutes=45,
        )
    except Exception as e:
        log(f"{team} failed: {type(e).__name__}: {e}")
        return {"status": "failed", "team": team, "summary": str(e), "report_path": "", "files_written": [], "verified_facts": [], "dead_ends": [], "recommendations": []}


async def conference(label, mandate):
    try:
        return await agent(
            COMMON + f"\nConference: {label}\n{mandate}\nWrite the conference result to {WIKI}/{label}.md.\n",
            phase="conference",
            schema=TEAM_SCHEMA,
            label=label,
            mode="ultra",
            vm_mode="shared",  # user explicitly authorized shared-VM agents and maximum concurrent Ultra workers
            soft_time_limit_minutes=35,
        )
    except Exception as e:
        log(f"{label} failed: {type(e).__name__}: {e}")
        return {"status": "failed", "team": label, "summary": str(e), "report_path": "", "files_written": [], "verified_facts": [], "dead_ends": [], "recommendations": []}


async def final_agent(label, mandate):
    return await agent(
        COMMON + f"\n{mandate}\nRead relevant reports in {WIKI}. Write the final report to {WIKI}/{label}.md.\n",
        phase="closure",
        schema=FINAL_SCHEMA,
        label=label,
        mode="ultra",
        vm_mode="shared",  # user explicitly authorized shared-VM agents and maximum concurrent Ultra workers
        soft_time_limit_minutes=45,
    )


async def batch(items, phase):
    results = []
    for i in range(0, len(items), 30):
        chunk = items[i:i + 30]
        log(f"{phase} batch {i // 30 + 1} launching size {len(chunk)}")
        results += await parallel([
            (lambda x=x: one(x[0], x[1], x[2], x[3] if len(x) > 3 else "swarm/wiki only", phase)) for x in chunk
        ])
    return results


async def main():
    await register_workflow({
        "name": "somi-fiscal-max-ultra-swarm",
        "description": "Maximum-width shared-VM Ultra implementation, formal research, verification, and adversarial closure swarm for Somi Fiscal",
        "soft_time_limit_minutes": 45,
        "subscribe": "refresh",
        "phases": [
            {"title": "wave0", "detail": "30 concurrent Ultra lanes: implementation and primary-source evidence", "count": len(LANES), "labels": [x[0] for x in LANES]},
            {"title": "conference", "detail": "cross-team critique and integration reconciliation", "count": len(CONFERENCES), "labels": [x[0] for x in CONFERENCES]},
            {"title": "closure", "detail": "independent verification and adversarial closure", "count": 2, "labels": ["final-verifier", "final-closure"]},
        ],
    })
    wave = await batch(LANES, "wave0")
    log("wave0 complete " + json.dumps({"ok": sum(x["status"] != "failed" for x in wave), "failed": sum(x["status"] == "failed" for x in wave)}))
    conf = await parallel([(lambda x=x: conference(x[0], x[1])) for x in CONFERENCES])
    log("conference complete " + json.dumps({"ok": sum(x["status"] != "failed" for x in conf), "failed": sum(x["status"] == "failed" for x in conf)}))
    verifier = await final_agent("final-verifier", "Independently verify the swarm outputs against the frozen release contract, primary evidence, generated artifacts, and code actually written. Correct mislabeled claims and produce the verified candidate integration checklist.")
    closure = await final_agent("final-closure", "Adversarial closure: try to kill the verified product. If it survives, produce the simplest correct integration path, cut list, strongest counterargument, operator decisions, and exact next checks. Use measured evidence only.")
    log("final closure " + json.dumps({
        "summary": closure.get("summary", ""),
        "report_path": closure.get("report_path", ""),
        "executive_answer": closure.get("executive_answer", "")[:1500],
        "counterargument": closure.get("strongest_counterargument", "")[:1000],
    }, sort_keys=True))

asyncio.run(main())
