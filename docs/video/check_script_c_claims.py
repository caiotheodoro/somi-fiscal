#!/usr/bin/env python3
"""Check every number used in docs/video/script-c.md against public/data/*.json.

Read-only, stdlib only. Exit 0 when all claims hold, 1 otherwise.
Usage: python3 docs/video/check_script_c_claims.py
"""

from __future__ import annotations

import hashlib
import json
import sys
from decimal import Decimal
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
DATA = ROOT / "public" / "data"

EXPECTED_SHA = {
    "presets.json": "3fafe4eb28c22536257db71fa4180d5c1c0f55cc0a45cd027ddb9f1da521756a",
    "evidence.json": "870872834a241eb9966548ef4688920a158609f7c8b7e3f4d44b24318a1b0c64",
    "duel-replay.json": "ac18257dc5fdc98dbbb5a19bbb0fd7ad271ded6770708f2dd7d1f3fd922a6e3e",
    "eval-scorecard.json": "ac719566263bd12015f6cd75be674462c59bee22833a5b52b8214e56b83a54ab",
    "scenario-vectors.json": "b6c820e9139fbc1dd11ef99b229cea90e837e43ad64ec9e6cb5209658cf71e97",
}

failures: list[str] = []
passed = 0


def check(label: str, got: object, want: object) -> None:
    global passed
    if got == want:
        passed += 1
    else:
        failures.append(f"{label}: got {got!r}, script says {want!r}")


def load(name: str) -> dict:
    raw = (DATA / name).read_bytes()
    check(f"sha256 {name}", hashlib.sha256(raw).hexdigest(), EXPECTED_SHA[name])
    return json.loads(raw)


presets = load("presets.json")
evidence = load("evidence.json")
duel = load("duel-replay.json")
scorecard = load("eval-scorecard.json")
scenario = load("scenario-vectors.json")
manifest = json.loads((DATA / "artifact-manifest.json").read_text(encoding="utf-8"))

for name, sha in EXPECTED_SHA.items():
    check(f"manifest {name}", manifest["artifacts"][name]["sha256"], sha)

# C2
check("engine commit", presets["engine"]["commit"], "9a708df74f5916ffdaad70efc75fec8c1f17c503")
check("row count", sum(len(p["rows"]) for p in presets["presets"]), 45)

# C3
ind = next(p for p in presets["presets"] if p["id"] == "industria-moveis")
check("preset label", ind["label"], "Indústria de móveis — venda B2B")
check("preset net price", ind["facts"]["net_price_ex_tax_brl"], "100000.00")
row = next(r for r in ind["rows"] if r["year"] == 2029)
dag = row["proof_dag"]
check(
    "2029 node order",
    [n["rule_id"] for n in dag],
    ["EC132_ADCT128_STEPDOWN_2029_2032", "LC87_ART13_ICMS_POR_DENTRO", "LC214_ART12_POR_FORA"],
)
check("2029 step-down in", dag[0]["inputs"]["base_rate"], "0.18")
check("2029 step-down out", dag[0]["output"], "0.162000")
check("2029 ICMS", dag[1]["output"], "19331.74")
check("2029 CBS/IBS", dag[2]["output"], {"cbs_brl": "8800.00", "ibs_brl": "1770.00"})
check("2029 total", row["answer"]["highlighted_tax_brl"], "29901.74")
check(
    "2029 nodes sum to total",
    Decimal(dag[1]["output"]) + Decimal(dag[2]["output"]["cbs_brl"]) + Decimal(dag[2]["output"]["ibs_brl"]),
    Decimal(row["answer"]["highlighted_tax_brl"]),
)
check(
    "2029 citations",
    [n["citation"] for n in dag],
    ["EC 132/2023 ADCT art. 128", "LC 87/1996 art. 13 § 1º, I", "LC 214/2025 art. 12 § 2º"],
)

# C4
check(
    "2029 coverage chips",
    [row["coverage"][k] for k in ("cbs_ibs_is_arithmetic", "legacy_tax_arithmetic", "post_2026_reference_rates")],
    ["Conferido com Receita", "Modelo próprio", "Alíquota estimada"],
)
check("schedule id", presets["rate_schedule"]["schedule_id"], "mf_nota_tecnica_est_26_5")
check("schedule label", presets["rate_schedule"]["label"], "official_baseline_est")

# C5 / C6
rfb = evidence["rfb_receipt"]
check("rfb mode", rfb["mode"], "live_rfb")
check("rfb vectors", (rfb["n_vectors"], rfb["n_compared"], rfb["n_discrepancies"]), (10000, 9897, 0))
check("rfb tolerance", rfb["tolerance_brl"], "0.00")
check("rfb seed", rfb["seed"], 11)
check("rfb fields", rfb["fields_compared"], ["vBC", "vIS", "vCBS", "vIBS", "pRedAliq"])
check("rfb commit", rfb["rfb_commit_sha"], "f1eebd7ce3157423b1a6aaca7dc1d6c3395452c4")
check("rfb db", rfb["rfb_db_version"]["version"], "V0073")
check("rfb receipt sha", rfb["sha256"], "03c97650333e5f53286f9cb25f922376cdd321af258a8bae17ec7aef55b50adc")
neg = rfb["negative_control"]
check("negative control", (neg["n_vectors"], neg["n_compared"], neg["discrepancies"]), (1000, 986, 11))
check("not_covered length", len(rfb["not_covered"]), 5)

# C7
check("replay status", duel["status"], "real_recorded_replay_runs_not_live")
check("replay model", duel["model_id"], "opencode-go/deepseek-v4.1-flash")
ex = {e["task_id"]: e for e in duel["examples"]}
check("replay card count", len(ex), 12)
e6 = ex["dev_T6_0006"]
check("0006 as_of", e6["as_of"], "2026-06-15")
check("0006 engine", e6["ground_truth"]["primary_tax_brl"], "22004.17")
check("0006 closed book", e6["closed_book"]["predicted_tax_brl"], "23972.51")
check("0006 closed book confidence", e6["closed_book"]["confidence"], 0.88)
check("0006 with statute", e6["oracle_statute"]["predicted_tax_brl"], "22004.17")
check(
    "0006 proof graph has no split-payment rule id",
    any("SPLIT" in n["rule_id"] for n in e6["proof_dag"]),
    False,
)
e0 = ex["dev_T6_0000"]
check("0000 statute error", e0["oracle_statute"]["error_brl"], "939.30")
check("0000 statute confidence", e0["oracle_statute"]["confidence"], 0.95)
check("0008 closed book unparseable", ex["dev_T6_0008"]["closed_book"]["parsed_ok"], False)
for arm, want in (("closed_book", 3), ("oracle_statute", 10)):
    exact = sum(
        1
        for e in duel["examples"]
        if e[arm]["error_brl"] is not None and Decimal(e[arm]["error_brl"]) == 0
    )
    check(f"exact count {arm}", exact, want)

# C8
check("scorecard status", scorecard["status"], "pilot_dev_val_only_not_test_frozen")
check("scorecard rows", len(scorecard["rows"]), 16)

# Insert
check(
    "scenario warning",
    scenario["warning"],
    "Hypothetical cash-timing arithmetic only; not a statement that split payment is in force.",
)

print(f"script-c claims: {passed} passed, {len(failures)} failed")
for f in failures:
    print("FAIL", f)
sys.exit(1 if failures else 0)
