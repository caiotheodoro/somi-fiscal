#!/usr/bin/env python3
"""Generate all static product artifacts from contabench.

The browser never reimplements statutory tax arithmetic. It consumes these artifacts.
"""

from __future__ import annotations

import hashlib
import json
import shutil
import subprocess
import sys
from datetime import date
from decimal import Decimal
from pathlib import Path
from typing import Any

ROOT = Path(__file__).resolve().parents[1]
CONTABENCH = Path("/home/ubuntu/repos/contabench")
OUT = ROOT / "public" / "data"
ENGINE_OUT = ROOT / "engine" / "contabench_vendored"

sys.path.insert(0, str(CONTABENCH / "src"))

from contabench.generators.suite import generate_full_split  # noqa: E402
from contabench.rules.transition import evaluate_transition  # noqa: E402
from contabench.schema import OFFICIAL_BASELINE_SCHEDULE  # noqa: E402


def dec(obj: Any) -> Any:
    if isinstance(obj, Decimal):
        return str(obj)
    if isinstance(obj, date):
        return obj.isoformat()
    if isinstance(obj, dict):
        return {str(k): dec(v) for k, v in obj.items()}
    if isinstance(obj, (list, tuple)):
        return [dec(v) for v in obj]
    if hasattr(obj, "model_dump"):
        return dec(obj.model_dump())
    return obj


def write_json(name: str, data: Any) -> None:
    OUT.mkdir(parents=True, exist_ok=True)
    payload = json.dumps(dec(data), ensure_ascii=False, indent=2, sort_keys=True) + "\n"
    (OUT / name).write_text(payload, encoding="utf-8")


def sha256(path: Path) -> str:
    return hashlib.sha256(path.read_bytes()).hexdigest()


def git_commit(repo: Path) -> str:
    return subprocess.check_output(["git", "-C", str(repo), "rev-parse", "HEAD"], text=True).strip()


def coverage_for_row(preset_id: str, year: int) -> dict[str, str]:
    rate_coverage = "Alíquota estatutária" if year <= 2026 else "Alíquota estimada"
    in_rfb_scope = year >= 2026 and preset_id not in {"servico-tecnologia", "exportacao"}
    arithmetic = "Método comparado com Receita" if in_rfb_scope else "Fora da conferência RFB"
    return {
        "cbs_ibs_is_arithmetic": arithmetic,
        "legacy_tax_arithmetic": "Modelo próprio",
        "post_2026_reference_rates": rate_coverage,
        "scope_note": "A calculadora RTC da Receita conferiu a aritmética do motor em vetores de fuzzing para vBC, vIS, vCBS, vIBS e pRedAliq; esta linha individual não foi enviada. O recibo não cobre ICMS/ISS/PIS/COFINS/IPI legados, situs ISS, créditos, dispensa do art. 348 ou Simples.",
    }


PRESETS = [
    {
        "id": "industria-moveis",
        "label": "Indústria de móveis — venda B2B",
        "operation": "Venda de mercadoria com IPI informado",
        "facts": {
            "operation_kind": "goods",
            "net_price_ex_tax_brl": "100000.00",
            "regime": "lucro_real",
            "legacy_icms_or_iss_rate": "0.18",
            "legacy_ipi_rate": "0.0975",
            "lc214_reduction_pct": "0.00",
            "selective_tax_category": "none",
        },
    },
    {
        "id": "bebida-acucarada",
        "label": "Bebida açucarada — IS hipotético",
        "operation": "Venda de mercadoria com alíquota de IS hipotética",
        "facts": {
            "operation_kind": "goods",
            "net_price_ex_tax_brl": "50000.00",
            "regime": "lucro_real",
            "legacy_icms_or_iss_rate": "0.18",
            "legacy_ipi_rate": "0.00",
            "lc214_reduction_pct": "0.00",
            "selective_tax_category": "sugary_beverage",
        },
    },
    {
        "id": "servico-tecnologia",
        "label": "Serviço de tecnologia — ISS",
        "operation": "Serviço tributado pelo município",
        "facts": {
            "operation_kind": "service",
            "net_price_ex_tax_brl": "80000.00",
            "regime": "lucro_real",
            "legacy_icms_or_iss_rate": "0.05",
            "legacy_ipi_rate": "0.00",
            "lc214_reduction_pct": "0.00",
            "selective_tax_category": "none",
        },
    },
    {
        "id": "cesta-reducao",
        "label": "Alimentos — redução de 60% (art. 128)",
        "operation": "Operação com redução presumida de alíquota",
        "facts": {
            "operation_kind": "goods",
            "net_price_ex_tax_brl": "25000.00",
            "regime": "lucro_presumido",
            "legacy_icms_or_iss_rate": "0.18",
            "legacy_ipi_rate": "0.00",
            "lc214_reduction_pct": "0.60",
            "selective_tax_category": "none",
        },
    },
    {
        "id": "exportacao",
        "label": "Exportação direta — imunidade",
        "operation": "Controle negativo: exportação direta",
        "facts": {
            "operation_kind": "goods",
            "net_price_ex_tax_brl": "120000.00",
            "regime": "lucro_real",
            "legacy_icms_or_iss_rate": "0.18",
            "legacy_ipi_rate": "0.0975",
            "is_export": True,
            "lc214_reduction_pct": "0.00",
            "selective_tax_category": "none",
        },
    },
]

YEARS = list(range(2025, 2034))


def export_presets() -> dict[str, Any]:
    presets = []
    for preset in PRESETS:
        rows = []
        for year in YEARS:
            answer, proof = evaluate_transition(
                preset["facts"], date(year, 6, 15), OFFICIAL_BASELINE_SCHEDULE
            )
            rows.append(
                {
                    "year": year,
                    "as_of": f"{year}-06-15",
                    "answer": answer,
                    "proof_dag": proof,
                    "coverage": coverage_for_row(preset["id"], year),
                }
            )
        presets.append({**preset, "rows": rows})
    return {
        "schema_version": "1.0.0",
        "generated_by": "scripts/export_static_data.py",
        "engine": engine_metadata(),
        "rate_schedule": OFFICIAL_BASELINE_SCHEDULE,
        "years": YEARS,
        "presets": presets,
    }


def engine_metadata() -> dict[str, Any]:
    commit = git_commit(CONTABENCH)
    return {
        "repo": "caiotheodoro/contabench",
        "commit": commit,
        "source_path": "src/contabench/rules/transition.py",
        "note": "contabench is the only tax engine; static rows are generated from this source",
    }


def export_evidence() -> dict[str, Any]:
    receipt_path = CONTABENCH / "data" / "manifests" / "rfb_diff_fuzz_receipt.json"
    card_path = CONTABENCH / "MEASUREMENT_CARD.json"
    receipt = json.loads(receipt_path.read_text(encoding="utf-8"))
    card = json.loads(card_path.read_text(encoding="utf-8"))
    return {
        "schema_version": "1.0.0",
        "engine": engine_metadata(),
        "rfb_receipt": {
            "source_path": "contabench/data/manifests/rfb_diff_fuzz_receipt.json",
            "sha256": sha256(receipt_path),
            "mode": receipt.get("mode"),
            "rfb_repo": receipt.get("rfb_repo"),
            "rfb_commit_sha": receipt.get("rfb_commit_sha"),
            "rfb_db_version": receipt.get("rfb_db_version"),
            "seed": receipt.get("seed"),
            "n_vectors": receipt.get("n_vectors"),
            "n_compared": receipt.get("n_compared"),
            "compared_by_stratum": receipt.get("compared_by_stratum"),
            "pairs_by_stratum": receipt.get("pairs_by_stratum"),
            "fields_compared": receipt.get("fields_compared"),
            "tolerance_brl": receipt.get("tolerance_brl"),
            "n_discrepancies": receipt.get("discrepancies") if isinstance(receipt.get("discrepancies"), int) else len(receipt.get("discrepancies", [])),
            "negative_control": receipt.get("negative_control"),
            "rfb_rejected": receipt.get("rfb_rejected"),
            "n_rfb_rejected": sum((receipt.get("rfb_rejected") or {}).values()),
            "excluded_not_implemented_by_rfb": receipt.get("excluded_not_implemented_by_rfb"),
            "not_covered": receipt.get("not_covered") + ["post-2026 reference-rate correctness"],
        },
        "baseline_measurement_card": {
            "source_path": "contabench/MEASUREMENT_CARD.json",
            "sha256": sha256(card_path),
            "split": card.get("split"),
            "seed": card.get("seed"),
            "n_items": card.get("n_items"),
            "n_trajectories": card.get("n_trajectories"),
            "arms": card.get("arms"),
        },
    }


def export_eval_scorecard() -> dict[str, Any]:
    rows = []
    runs_dir = CONTABENCH / "results" / "llm_runs"
    for path in sorted(runs_dir.glob("*_summary.json")):
        raw = json.loads(path.read_text(encoding="utf-8"))
        strict = raw.get("audit_strict", {})
        rows.append(
            {
                "artifact": f"contabench/results/llm_runs/{path.name}",
                "sha256": sha256(path),
                "model_id": raw.get("model_id"),
                "arm": raw.get("arm"),
                "split": raw.get("split"),
                "seed": raw.get("seed"),
                "prompt_variant": raw.get("prompt_variant"),
                "n_items": raw.get("n_items"),
                "n_unparseable": raw.get("n_unparseable"),
                "n_truncated_by_token_budget": raw.get("n_truncated_by_token_budget"),
                "list_cost_usd": raw.get("list_cost_usd"),
                "exact_accuracy": strict.get("exact_accuracy"),
                "centavo_accuracy": strict.get("centavo_accuracy"),
                "fields_accuracy": strict.get("fields_accuracy"),
                "citation_dag_f1": strict.get("citation_dag_f1"),
                "efl_bps_mean": (strict.get("efl_bps") or {}).get("mean"),
                "efl_bps_ci_low": (strict.get("efl_bps") or {}).get("ci_low"),
                "efl_bps_ci_high": (strict.get("efl_bps") or {}).get("ci_high"),
                "abstain_rate": strict.get("abstain_rate"),
                "adaptive_ece_15": (strict.get("calibration") or {}).get("adaptive_ece_15"),
            }
        )
    return {
        "schema_version": "1.0.0",
        "status": "pilot_dev_val_only_not_test_frozen",
        "warning": "Pilot pipeline shakedown rows; not confirmatory benchmark results. Includes strong and weak outcomes without cherry-picking.",
        "rows": rows,
    }


def export_replay() -> dict[str, Any]:
    items, trajectories = generate_full_split("dev", n_per_family=100)
    item_map = {it.task_id: it for it in items}
    runs = {}
    for arm in ["arm0_parametric", "arm1b_oracle_statute"]:
        path = CONTABENCH / "results" / "llm_runs" / f"opencode-go_deepseek-v4.1-flash_{arm}_dev_s0_p0_k10.jsonl"
        preds = {}
        for line in path.read_text(encoding="utf-8").splitlines():
            if line.strip():
                pred = json.loads(line)
                preds[pred["task_id"]] = pred
        runs[arm] = preds
    selected = []
    # Prefer T6 and T7 because they are the product's transition story; include wrong and right cases.
    for it in items:
        if it.family not in {"T6_transition_calc", "T7_temporal_trajectories"}:
            continue
        closed = runs["arm0_parametric"].get(it.task_id)
        statute = runs["arm1b_oracle_statute"].get(it.task_id)
        if not closed or not statute:
            continue
        selected.append((it, closed, statute))
        if len(selected) >= 12:
            break
    examples = []
    for it, closed, statute in selected:
        truth_tax = it.ground_truth.get("primary_tax_brl") or it.ground_truth.get("net_cash_payable_brl")
        def pack(pred: dict[str, Any]) -> dict[str, Any]:
            predicted = pred.get("predicted_tax_brl")
            err = None
            try:
                err = str(Decimal(str(predicted)) - Decimal(str(truth_tax)))
            except Exception:
                pass
            return {
                "parsed_ok": pred.get("parsed_ok"),
                "abstained": pred.get("abstained"),
                "predicted_tax_brl": predicted,
                "error_brl": err,
                "predicted_fields": pred.get("predicted_fields"),
                "cited_rule_ids": pred.get("cited_rule_ids"),
                "confidence": pred.get("confidence"),
                "raw_text": pred.get("raw_text", "")[:5000],
                "prompt_sha256": pred.get("prompt_sha256"),
            }
        examples.append(
            {
                "task_id": it.task_id,
                "family": it.family,
                "as_of": it.as_of,
                "transaction_value_brl": it.transaction_value_brl,
                "facts": it.facts,
                "prompt_pt": it.prompt_pt,
                "ground_truth": it.ground_truth,
                "proof_dag": it.proof_dag,
                "closed_book": pack(closed),
                "oracle_statute": pack(statute),
            }
        )
    return {
        "schema_version": "1.0.0",
        "model_id": "opencode-go/deepseek-v4.1-flash",
        "split": "dev",
        "seed": 0,
        "prompt_variant": 0,
        "limit_per_family": 10,
        "status": "real_recorded_replay_runs_not_live",
        "examples": examples,
    }


def export_scenario_vectors() -> dict[str, Any]:
    # Scenario Lab is cash timing, not tax law. These fixed vectors let the independent TS implementation
    # be differentially tested against this Python implementation.
    vectors = []
    for i, (tax, withheld, lag, recovery) in enumerate(
        [
            ("1000.00", "0.20", 5, 30),
            ("12345.67", "0.35", 15, 60),
            ("500.00", "0.00", 0, 0),
            ("99999.99", "1.00", 45, 90),
            ("77.77", "0.50", 1, 2),
        ]
    ):
        tax_d = Decimal(tax)
        withheld_amt = (tax_d * Decimal(withheld)).quantize(Decimal("0.01"))
        daily = Decimal("0.0005")
        float_cost = (withheld_amt * daily * Decimal(lag)).quantize(Decimal("0.01"))
        recovery_cost = (withheld_amt * daily * Decimal(recovery)).quantize(Decimal("0.01"))
        vectors.append(
            {
                "id": f"scenario-vector-{i}",
                "input": {
                    "tax_due_brl": tax,
                    "withholding_pct": withheld,
                    "settlement_lag_days": lag,
                    "credit_recovery_lag_days": recovery,
                    "daily_carrying_cost_rate": str(daily),
                },
                "expected": {
                    "withheld_brl": str(withheld_amt),
                    "settlement_float_cost_brl": str(float_cost),
                    "credit_recovery_cost_brl": str(recovery_cost),
                    "total_timing_cost_brl": str(float_cost + recovery_cost),
                },
            }
        )
    return {
        "schema_version": "1.0.0",
        "warning": "Hypothetical cash-timing arithmetic only; not a statement that split payment is in force.",
        "vectors": vectors,
    }


def vendor_engine() -> dict[str, Any]:
    files = [
        CONTABENCH / "src" / "contabench" / "schema.py",
        CONTABENCH / "src" / "contabench" / "rules" / "registry.py",
        CONTABENCH / "src" / "contabench" / "rules" / "transition.py",
    ]
    (ENGINE_OUT / "rules").mkdir(parents=True, exist_ok=True)
    (ENGINE_OUT / "__init__.py").write_text('"""Vendored narrow contabench transition engine reference."""\n', encoding="utf-8")
    (ENGINE_OUT / "rules" / "__init__.py").write_text("", encoding="utf-8")
    inventory = []
    for src in files:
        rel = "rules/" + src.name if src.parent.name == "rules" else src.name
        dst = ENGINE_OUT / rel
        shutil.copy2(src, dst)
        inventory.append({"source": str(src.relative_to(CONTABENCH)), "dest": str(dst.relative_to(ROOT)), "sha256": sha256(src)})
    meta = {"engine": engine_metadata(), "copied_files": inventory}
    (ROOT / "engine" / "VENDORED_PROVENANCE.json").write_text(json.dumps(meta, indent=2) + "\n", encoding="utf-8")
    return meta


def main() -> None:
    vendored = vendor_engine()
    write_json("presets.json", export_presets())
    write_json("evidence.json", export_evidence())
    write_json("eval-scorecard.json", export_eval_scorecard())
    write_json("duel-replay.json", export_replay())
    write_json("scenario-vectors.json", export_scenario_vectors())
    manifest = {
        "schema_version": "1.0.0",
        "generated_at_utc": subprocess.check_output(["date", "-u", "+%Y-%m-%dT%H:%M:%SZ"], text=True).strip(),
        "artifacts": {},
        "vendored_engine": vendored,
    }
    for name in ["presets.json", "evidence.json", "eval-scorecard.json", "duel-replay.json", "scenario-vectors.json"]:
        manifest["artifacts"][name] = {"sha256": sha256(OUT / name)}
    write_json("artifact-manifest.json", manifest)
    print(json.dumps({"ok": True, "artifacts": sorted(manifest["artifacts"])}, indent=2))


if __name__ == "__main__":
    main()
