#!/usr/bin/env python3
"""Generate all static product artifacts from contabench.

The browser never reimplements statutory tax arithmetic. It consumes these artifacts.
"""

from __future__ import annotations

import hashlib
import json
import os
import shutil
import subprocess
import sys
from datetime import date
from decimal import Decimal
from pathlib import Path
from typing import Any

ROOT = Path(__file__).resolve().parents[1]
CONTABENCH = Path(os.environ.get("CONTABENCH_REPO", str(Path(__file__).resolve().parents[2] / "contabench")))
OUT = ROOT / "public" / "data"
ENGINE_OUT = ROOT / "engine" / "contabench_vendored"

sys.path.insert(0, str(CONTABENCH / "src"))

from contabench.generators.suite import generate_full_split  # noqa: E402
from contabench.rules.transition import evaluate_transition  # noqa: E402
from contabench.schema import (  # noqa: E402
    COUNTERFACTUAL_SENATE_HIGH,
    COUNTERFACTUAL_SENATE_LOW,
    OFFICIAL_BASELINE_SCHEDULE,
)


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


def export_presets_for_schedule(schedule: Any) -> dict[str, Any]:
    presets = []
    for preset in PRESETS:
        rows = []
        for year in YEARS:
            answer, proof = evaluate_transition(
                preset["facts"], date(year, 6, 15), schedule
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
        "rate_schedule": schedule,
        "years": YEARS,
        "presets": presets,
    }


def export_presets() -> dict[str, Any]:
    return export_presets_for_schedule(OFFICIAL_BASELINE_SCHEDULE)


def export_rate_sensitivity() -> dict[str, Any]:
    return {
        "schema_version": "1.0.0",
        "generated_by": "scripts/export_static_data.py",
        "engine": engine_metadata(),
        "note": "Counterfactual Senate reference-rate schedules computed offline by contabench; post-2026 rates are sensitivity assumptions, not settled statutory law.",
        "total_reference_rates": {
            OFFICIAL_BASELINE_SCHEDULE.schedule_id: str(
                OFFICIAL_BASELINE_SCHEDULE.cbs_reference_rate + OFFICIAL_BASELINE_SCHEDULE.ibs_total_reference_rate
            ),
            COUNTERFACTUAL_SENATE_LOW.schedule_id: str(
                COUNTERFACTUAL_SENATE_LOW.cbs_reference_rate + COUNTERFACTUAL_SENATE_LOW.ibs_total_reference_rate
            ),
            COUNTERFACTUAL_SENATE_HIGH.schedule_id: str(
                COUNTERFACTUAL_SENATE_HIGH.cbs_reference_rate + COUNTERFACTUAL_SENATE_HIGH.ibs_total_reference_rate
            ),
        },
        "schedules": {
            COUNTERFACTUAL_SENATE_LOW.schedule_id: export_presets_for_schedule(COUNTERFACTUAL_SENATE_LOW),
            COUNTERFACTUAL_SENATE_HIGH.schedule_id: export_presets_for_schedule(COUNTERFACTUAL_SENATE_HIGH),
        },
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


RUNS_DIR = CONTABENCH / "results" / "llm_runs"
ART47_RULE = "LC214_ART47_SPLIT_PAYMENT_CREDIT"
EXPORT_RULE = "EXPORT_IMMUNITY_ALL_REGIMES"
CENT = Decimal("0.01")

RUN_DATE_STATUS = "not_recorded_upstream"
RUN_DATE_NOTE = (
    "No per-call or per-run timestamp exists in the upstream answer files (*.jsonl), usage sidecars "
    "(*.usage.jsonl) or summaries. run_date is therefore null. The raw_git_* fields are author dates of the "
    "contabench commits that first added and last changed the raw answer file: the answers were collected no "
    "later than the last commit, and answer files are append-only caches that were resumed across days "
    "(contabench DECISIONS.md D021). They are bounds, not run dates."
)

METRIC_DEFINITIONS = {
    "centavo_accuracy": {
        "role": "primary",
        "label_pt": "Acerto ao centavo",
        "definition": "Share of items whose parsed, non-abstained primary_tax_brl equals the engine value exactly (difference R$ 0.00). Unparseable answers count as wrong.",
        "source": "contabench/src/contabench/eval/loss.py (centavo_hits in score_predictions)",
    },
    "exact_accuracy": {
        "role": "secondary_looser_tolerance",
        "label_pt": "Acerto com tolerância de R$ 0,05",
        "definition": "Upstream field name is exact_accuracy, but it is not centavo-exact: an answer counts when |predicted - engine| <= accuracy_tolerance_brl (R$ 0.05). It is always >= centavo_accuracy.",
        "tolerance_brl": "0.05",
        "upstream_rationale": "primary_tax_brl sums up to five published values, each validated within R$ 0.01 by NT 2025.002-RTC (contabench DECISIONS.md D005, D010).",
        "source": "contabench/src/contabench/eval/loss.py (ACCURACY_TOLERANCE_BRL)",
        "same_value_as": "accuracy_within_tolerance",
    },
}


def git_file_bounds(repo: Path, rel: str) -> dict[str, Any]:
    """Author dates of the commits that first added and last changed a file. Bounds only, never a run date."""
    out = subprocess.check_output(
        ["git", "-C", str(repo), "log", "--follow", "--format=%H %aI", "--", rel], text=True
    ).split("\n")
    rows = [ln.split(" ", 1) for ln in out if ln.strip()]
    if not rows:
        return {"raw_git_first_commit": None, "raw_git_first_commit_at": None, "raw_git_last_commit": None, "raw_git_last_commit_at": None, "raw_git_n_commits": 0}
    return {
        "raw_git_first_commit": rows[-1][0],
        "raw_git_first_commit_at": rows[-1][1],
        "raw_git_last_commit": rows[0][0],
        "raw_git_last_commit_at": rows[0][1],
        "raw_git_n_commits": len(rows),
    }


def export_eval_scorecard() -> dict[str, Any]:
    rows = []
    for path in sorted(RUNS_DIR.glob("*_summary.json")):
        raw = json.loads(path.read_text(encoding="utf-8"))
        strict = raw.get("audit_strict", {})
        stem = path.name[: -len("_summary.json")]
        answers = RUNS_DIR / f"{stem}.jsonl"
        usage = RUNS_DIR / f"{stem}.usage.jsonl"
        tolerance = strict.get("accuracy_tolerance_brl")
        # No hidden fallback: the labels below are only true for this tolerance and ordering.
        if tolerance != "0.05":
            raise SystemExit(f"{path.name}: accuracy_tolerance_brl is {tolerance!r}, labels assume 0.05")
        if strict.get("centavo_accuracy") is None or strict["centavo_accuracy"] > strict["exact_accuracy"]:
            raise SystemExit(f"{path.name}: centavo_accuracy missing or above tolerance accuracy")
        rows.append(
            {
                "artifact": f"contabench/results/llm_runs/{path.name}",
                "sha256": sha256(path),
                "raw_artifact": f"contabench/results/llm_runs/{answers.name}",
                "raw_sha256": sha256(answers),
                "usage_artifact": f"contabench/results/llm_runs/{usage.name}",
                "usage_sha256": sha256(usage),
                "model_id": raw.get("model_id"),
                "arm": raw.get("arm"),
                "split": raw.get("split"),
                "seed": raw.get("seed"),
                "prompt_variant": raw.get("prompt_variant"),
                "n_items": raw.get("n_items"),
                "limit_per_family": raw.get("limit_per_family"),
                "max_tokens": raw.get("max_tokens"),
                "n_usage_rows": raw.get("n_usage_rows"),
                "n_unparseable": raw.get("n_unparseable"),
                "n_truncated_by_token_budget": raw.get("n_truncated_by_token_budget"),
                "list_cost_usd": raw.get("list_cost_usd"),
                "centavo_accuracy": strict.get("centavo_accuracy"),
                "exact_accuracy": strict.get("exact_accuracy"),
                "accuracy_within_tolerance": strict.get("exact_accuracy"),
                "accuracy_tolerance_brl": tolerance,
                "fields_accuracy": strict.get("fields_accuracy"),
                "citation_dag_f1": strict.get("citation_dag_f1"),
                "efl_bps_mean": (strict.get("efl_bps") or {}).get("mean"),
                "efl_bps_ci_low": (strict.get("efl_bps") or {}).get("ci_low"),
                "efl_bps_ci_high": (strict.get("efl_bps") or {}).get("ci_high"),
                "abstain_rate": strict.get("abstain_rate"),
                "adaptive_ece_15": (strict.get("calibration") or {}).get("adaptive_ece_15"),
                "run_date": None,
                "run_date_status": RUN_DATE_STATUS,
                **git_file_bounds(CONTABENCH, f"results/llm_runs/{answers.name}"),
            }
        )
    return {
        "schema_version": "1.1.0",
        "status": "pilot_dev_val_only_not_test_frozen",
        "warning": "Pilot pipeline shakedown rows; not confirmatory benchmark results. Includes strong and weak outcomes without cherry-picking.",
        "primary_metric": "centavo_accuracy",
        "metric_definitions": METRIC_DEFINITIONS,
        "run_dates": {"status": RUN_DATE_STATUS, "note": RUN_DATE_NOTE},
        "caveats": [
            "Rows are 110-item pilot subsets (first 10 items per family, first 10 five-date trajectories) on dev and val_cal; test_frozen was never scored.",
            "Upstream revised prompts and gold answers after reading these answers (contabench DECISIONS.md D008-D017), so neither split is untouched.",
            "The 32000-token completion budget (max_tokens, reasoning included) was not enforced evenly across models; do not rank models from these rows.",
            "list_cost_usd sums every logged call (n_usage_rows), including answers later superseded; it is a gateway list price, not an invoice.",
        ],
        "rows": rows,
    }


def load_run(arm: str) -> tuple[dict[str, dict[str, Any]], dict[tuple[str, str], dict[str, Any]], dict[str, Any]]:
    stem = f"opencode-go_deepseek-v4.1-flash_{arm}_dev_s0_p0_k10"
    preds: dict[str, dict[str, Any]] = {}
    for line in (RUNS_DIR / f"{stem}.jsonl").read_text(encoding="utf-8").splitlines():
        if line.strip():
            pred = json.loads(line)
            preds[pred["task_id"]] = pred  # append-only cache: the last row per task is the scored one
    usage: dict[tuple[str, str], dict[str, Any]] = {}
    for line in (RUNS_DIR / f"{stem}.usage.jsonl").read_text(encoding="utf-8").splitlines():
        if line.strip():
            row = json.loads(line)
            usage[(row["task_id"], row["prompt_sha256"])] = row
    summary = json.loads((RUNS_DIR / f"{stem}_summary.json").read_text(encoding="utf-8"))
    source = {
        "arm": arm,
        "answers": f"contabench/results/llm_runs/{stem}.jsonl",
        "answers_sha256": sha256(RUNS_DIR / f"{stem}.jsonl"),
        "usage": f"contabench/results/llm_runs/{stem}.usage.jsonl",
        "usage_sha256": sha256(RUNS_DIR / f"{stem}.usage.jsonl"),
        "summary": f"contabench/results/llm_runs/{stem}_summary.json",
        "summary_sha256": sha256(RUNS_DIR / f"{stem}_summary.json"),
        "max_tokens": summary.get("max_tokens"),
        "run_date": None,
        "run_date_status": RUN_DATE_STATUS,
        **git_file_bounds(CONTABENCH, f"results/llm_runs/{stem}.jsonl"),
    }
    return preds, usage, source


def text_sha256(text: str) -> str:
    return hashlib.sha256(text.encode("utf-8")).hexdigest()


def user_prompt_from_materials(arm: str, family: str, prompt_pt: str, materials: dict[str, Any]) -> str:
    """Rebuild one arm's user prompt from the shipped materials only (never from contabench helpers)."""
    if arm == "arm0_parametric":
        return prompt_pt
    context = materials["oracle_contexts"][materials["oracle_context_by_family"][family]]["text"]
    return f"{materials['oracle_header']}\n{context}\n\nCASO:\n{prompt_pt}"


def hash_from_materials(arm: str, family: str, prompt_pt: str, materials: dict[str, Any]) -> str:
    user = user_prompt_from_materials(arm, family, prompt_pt, materials)
    return text_sha256(f"{materials['system_prompt']}\x00{user}")


def build_prompt_materials(families: list[str]) -> dict[str, Any]:
    from contabench.harness.api_runner import ORACLE_HEADER, PROMPT_PARAPHRASES, SYSTEM_PROMPT  # noqa: PLC0415
    from contabench.rules.statute_corpus import oracle_context  # noqa: PLC0415

    if PROMPT_PARAPHRASES[0] != "":
        raise SystemExit("prompt variant 0 is no longer the empty paraphrase; the shipped recipe would be wrong")
    contexts: dict[str, dict[str, Any]] = {}
    by_family: dict[str, str] = {}
    for family in families:
        text = oracle_context(family)
        digest = text_sha256(text)
        contexts[digest] = {"text": text, "n_chars": len(text), "n_bytes_utf8": len(text.encode("utf-8"))}
        by_family[family] = digest
    corpus = CONTABENCH / "data" / "statutes" / "corpus.json"
    return {
        "schema_version": "1.0.0",
        "purpose": "Exact text needed to recompute every prompt_sha256 shown in duel-replay.json. Reference material, not loaded by the app at first paint.",
        "engine": engine_metadata(),
        "hash_recipe": {
            "algorithm": "sha256 over UTF-8 bytes, lowercase hex",
            "hashed_text": "system_prompt + U+0000 + user_prompt",
            "user_prompt": {
                "arm0_parametric": "prompt_pt",
                "arm1b_oracle_statute": "oracle_header + LF + oracle_contexts[oracle_context_by_family[family]].text + LF + LF + 'CASO:' + LF + prompt_pt",
            },
            "prompt_variant": 0,
            "prompt_variant_note": "Variant 0 appends nothing. Variants 1 and 2 (scorecard rows only) append one sentence that is not shipped here.",
            "prompt_pt_source": "duel-replay.json examples[].prompt_pt",
            "source": "contabench/src/contabench/harness/api_runner.py (SYSTEM_PROMPT, ORACLE_HEADER, prompt_sha256, build_arm_prompt)",
            "python": "hashlib.sha256((system_prompt + '\\x00' + user_prompt).encode('utf-8')).hexdigest()",
        },
        "system_prompt": SYSTEM_PROMPT,
        "system_prompt_sha256": text_sha256(SYSTEM_PROMPT),
        "oracle_header": ORACLE_HEADER,
        "oracle_context_by_family": by_family,
        "oracle_contexts": contexts,
        "statute_corpus": {
            "source_path": "contabench/data/statutes/corpus.json",
            "sha256": sha256(corpus),
            "note": "Statute excerpts are compiled Planalto text assembled by contabench scripts/build_statute_corpus.py. The context lists every rule of the family, including provisions that do not apply to a given case or date.",
        },
        "limits": [
            "Recomputing a hash proves the shipped text is the text that was hashed at run time. It does not prove what the provider's model received or returned.",
            "Only the dev seed 0 variant 0 duel examples are covered; other scorecard rows have no per-item prompts shipped.",
        ],
    }


def money(value: Any) -> Decimal:
    return Decimal(str(value))


def pt_money(value: Decimal) -> str:
    return f"{value:,.2f}".replace(",", "X").replace(".", ",").replace("X", ".")


def curate(it: Any, closed: dict[str, Any], is_control: bool) -> dict[str, Any]:
    """Mechanical flags from the engine's own output. Not a legal opinion; no professional reviewed these."""
    g = it.ground_truth
    rules = [s.rule_id for s in it.proof_dag]
    year = it.as_of.year
    credit = money(g["recoverable_credit_brl"])
    ibs_cbs = money(g["cbs_highlighted_brl"]) + money(g["ibs_highlighted_brl"])
    highlighted = money(g["highlighted_tax_brl"])
    truth = money(g["primary_tax_brl"])
    prior = money(it.facts.get("prior_stage_tax_paid_brl", "0"))
    flags: list[str] = []
    notes: list[str] = []
    if ART47_RULE in rules:
        flags.append("art47_credit_step")
    if credit > 0:
        flags.append("prior_stage_credit_netted_per_operation")
        notes.append(
            f"O valor do motor desconta, nesta única operação, um crédito de R$ {pt_money(credit)} informado no enunciado "
            "(`prior_stage_tax_paid_brl`). Isso é uma hipótese do benchmark declarada no ALVO do enunciado, não a apuração "
            "periódica prevista na lei."
        )
        flags.append("credit_not_segregated_ibs_cbs")
        notes.append(
            "O crédito entra como um valor único, sem separar IBS e CBS; o art. 47, § 1º, I, da LC 214/2025 exige apropriação segregada."
        )
    if credit > ibs_cbs:
        flags.append("credit_exceeds_ibs_cbs_debit")
        notes.append(
            f"O crédito (R$ {pt_money(credit)}) é maior que o IBS e a CBS destacados (R$ {pt_money(ibs_cbs)}); a diferença reduz tributos legados "
            "ou é descartada no piso zero. O produto não afirma que a lei permite essa compensação."
        )
    if ART47_RULE in rules and credit == 0 and prior > 0:
        flags.append("art47_credit_denied")
        notes.append(
            "O crédito informado (R$ %s) foi negado porque o enunciado marca o débito do fornecedor como não extinto "
            "(`prior_stage_extinguished` = false). A condição é um dado hipotético do caso." % pt_money(prior)
        )
    if ART47_RULE in rules:
        notes.append(
            "A etapa cita o art. 47 e os arts. 31 a 35 (split payment). Esta revisão não confirmou se o split payment "
            "está em operação. O exemplo não depende disso, apenas do dado hipotético de extinção do débito."
        )
    if truth == 0:
        flags.append("zero_truth")
        if highlighted > 0:
            flags.append("zero_truth_from_credit_floor")
        elif not is_control:
            notes.append("O valor do motor é R$ 0,00 antes de qualquer crédito (alíquota zero no caso); acertar zero aqui ensina pouco.")
    closed_pred = closed.get("predicted_tax_brl")
    if closed_pred is not None and "zero_truth_from_credit_floor" in flags and money(closed_pred) == money(g["legacy_tax_brl"]):
        flags.append("closed_book_matched_legacy_not_engine_zero")
        notes.append(
            "A resposta fechada coincide com o tributo legado antes do piso de crédito, não com o valor zero do motor; "
            "ela é erro neste exemplo, mesmo quando parece próxima do valor destacado na nota."
        )
    if is_control:
        flags.append("null_flip_control")
        notes.append(
            "Controle negativo do benchmark (exportação): o valor é R$ 0,00 em todas as datas. Fica como controle, não como "
            "evidência de capacidade; as outras quatro datas desta trajetória foram omitidas por repetirem o mesmo resultado."
        )
    if year >= 2027:
        flags.append("post_2026_reference_rates_estimated")
    if not closed.get("parsed_ok") :
        flags.append("closed_book_unparseable")
    if "art47_credit_step" in flags or credit > 0:
        tier = "contestable_premise"
    elif is_control or (truth == 0 and highlighted == 0):
        tier = "low_information"
    else:
        tier = "primary"
    return {
        "tier": tier,
        "flags": flags,
        "notes_pt": notes,
        "reviewed_by_tax_professional": False,
        "upstream_subtask": it.subtask,
        "upstream_cluster_id": it.cluster_id,
    }


def export_replay() -> tuple[dict[str, Any], dict[str, Any]]:
    items, trajectories = generate_full_split("dev", n_per_family=100)
    arms = {"closed_book": "arm0_parametric", "oracle_statute": "arm1b_oracle_statute"}
    runs = {key: load_run(arm) for key, arm in arms.items()}
    limit = 10
    families = ["T6_transition_calc", "T7_temporal_trajectories"]
    materials = build_prompt_materials(families)

    # Pool = every T6/T7 item of the k=10 pilot subset (contabench cli.py run-arm), recorded on both arms.
    keep_traj = {it.task_id: tr for tr in trajectories[:limit] for it in tr.items}
    pool: list[Any] = []
    n_t6 = 0
    for it in items:
        if it.family == "T6_transition_calc":
            n_t6 += 1
            if n_t6 <= limit:
                pool.append(it)
        elif it.family == "T7_temporal_trajectories" and it.task_id in keep_traj:
            pool.append(it)
    for it in pool:
        for key in arms:
            if it.task_id not in runs[key][0]:
                raise SystemExit(f"{it.task_id}: no recorded {key} answer; refusing to export a partial pool")

    def pack(it: Any, key: str) -> dict[str, Any]:
        preds, usage, _ = runs[key]
        pred = preds[it.task_id]
        truth = money(it.ground_truth["primary_tax_brl"])
        # Reproducibility gate: the recorded hash must be recomputable from the shipped materials alone.
        rebuilt = hash_from_materials(arms[key], it.family, it.prompt_pt, materials)
        if rebuilt != pred.get("prompt_sha256"):
            raise SystemExit(f"{it.task_id}/{key}: prompt_sha256 not reproducible from shipped materials")
        call = usage.get((it.task_id, pred["prompt_sha256"]))
        predicted = pred.get("predicted_tax_brl")
        err = None
        if pred.get("parsed_ok") and predicted is not None:
            err = money(predicted) - truth
        answered = bool(pred.get("parsed_ok")) and not pred.get("abstained") and err is not None
        raw_text = pred.get("raw_text", "")
        return {
            "arm": arms[key],
            "parsed_ok": pred.get("parsed_ok"),
            "abstained": pred.get("abstained"),
            "predicted_tax_brl": predicted,
            "error_brl": None if err is None else str(err),
            "centavo_exact": answered and err == 0,
            "within_tolerance": answered and abs(err) <= Decimal("0.05"),
            "predicted_fields": pred.get("predicted_fields"),
            "cited_rule_ids": pred.get("cited_rule_ids"),
            "confidence": pred.get("confidence"),
            "raw_text": raw_text[:5000],
            "raw_text_truncated_for_display": len(raw_text) > 5000,
            "prompt_sha256": pred.get("prompt_sha256"),
            "finish_reason": (call or {}).get("finish_reason"),
            "prompt_tokens": (call or {}).get("prompt_tokens"),
            "completion_tokens": (call or {}).get("completion_tokens"),
            "reasoning_tokens": (call or {}).get("reasoning_tokens"),
            "attempts": (call or {}).get("attempts"),
            "usage_row_found": call is not None,
        }

    def outcome(side: dict[str, Any]) -> str:
        if not side["parsed_ok"]:
            return "unparseable"
        if side["abstained"]:
            return "abstained"
        if side["centavo_exact"]:
            return "centavo_exact"
        return "within_tolerance_not_exact" if side["within_tolerance"] else "wrong"

    def tally(rows: list[dict[str, Any]]) -> dict[str, Any]:
        out: dict[str, Any] = {"n": len(rows)}
        for key in arms:
            counts = {k: 0 for k in ["centavo_exact", "within_tolerance_not_exact", "wrong", "abstained", "unparseable"]}
            for row in rows:
                counts[outcome(row[key])] += 1
            out[key] = counts
        return out

    control_ids = {it.task_id for tr in trajectories[:limit] if tr.is_null_flip_control for it in tr.items}
    packed = []
    for it in pool:
        closed, statute = pack(it, "closed_book"), pack(it, "oracle_statute")
        packed.append(
            {
                "task_id": it.task_id,
                "family": it.family,
                "as_of": it.as_of,
                "transaction_value_brl": it.transaction_value_brl,
                "facts": it.facts,
                "prompt_pt": it.prompt_pt,
                "ground_truth": it.ground_truth,
                "proof_dag": it.proof_dag,
                "curation": curate(it, closed, it.task_id in control_ids),
                "closed_book": closed,
                "oracle_statute": statute,
            }
        )

    # Display rule, fixed before looking at outcomes and independent of them:
    #   all pilot T6 items + the first trajectory that is not a null-flip control (all its dates)
    #   + the first date of the first null-flip control trajectory.
    first_real = next(tr for tr in trajectories[:limit] if not tr.is_null_flip_control)
    first_control = next(tr for tr in trajectories[:limit] if tr.is_null_flip_control)
    show = {it.task_id for it in pool if it.family == "T6_transition_calc"}
    show |= {it.task_id for it in first_real.items}
    show.add(first_control.items[0].task_id)
    examples = [row for row in packed if row["task_id"] in show]
    tiers = ["primary", "contestable_premise", "low_information"]

    replay = {
        "schema_version": "1.1.0",
        "model_id": "opencode-go/deepseek-v4.1-flash",
        "split": "dev",
        "seed": 0,
        "prompt_variant": 0,
        "limit_per_family": limit,
        "status": "real_recorded_replay_runs_not_live",
        "primary_metric": "centavo_exact",
        "metric_note": "centavo_exact means the recorded answer equals the engine value to R$ 0.00. within_tolerance is the looser upstream rule (|error| <= R$ 0.05) behind the scorecard field exact_accuracy.",
        "accuracy_tolerance_brl": "0.05",
        "run_dates": {"status": RUN_DATE_STATUS, "note": RUN_DATE_NOTE},
        "source_runs": [runs[key][2] for key in arms],
        "prompt_reproduction": {
            "materials": "prompt-materials.json",
            "verified_at_export": True,
            "n_hashes_verified": 2 * len(examples),
            "note": "At export, every prompt_sha256 below was recomputed from prompt-materials.json plus the example's prompt_pt and matched the recorded value. The hash covers system prompt + user prompt, not prompt_pt alone.",
        },
        "curation": {
            "reviewed_by_tax_professional": False,
            "selection_rule": "Outcome-independent: all 10 T6 items of the pilot subset, every date of the first T7 trajectory that is not an upstream null-flip control, and the first date of the first null-flip control (export) trajectory.",
            "tier_definitions": {
                "primary": "Engine value does not depend on the per-operation credit hypothesis and is not a zero-value control.",
                "contestable_premise": "Engine value depends on the benchmark's credit hypothesis (art. 47 step in the proof, or a prior-stage credit netted inside one operation). Shown with its notes; do not present as settled law.",
                "low_information": "Zero-value control or zero-rate case; a correct answer says little about capability.",
            },
            "flag_definitions": {
                "art47_credit_step": "Proof DAG contains LC214_ART47_SPLIT_PAYMENT_CREDIT.",
                "prior_stage_credit_netted_per_operation": "recoverable_credit_brl > 0 is subtracted inside this single operation.",
                "credit_not_segregated_ibs_cbs": "The credit is one amount, not split between IBS and CBS.",
                "credit_exceeds_ibs_cbs_debit": "recoverable_credit_brl > cbs_highlighted_brl + ibs_highlighted_brl.",
                "art47_credit_denied": "A stated prior-stage amount produced zero credit because prior_stage_extinguished is false.",
                "zero_truth": "Engine primary_tax_brl is 0.00.",
                "zero_truth_from_credit_floor": "Engine value is 0.00 only because the credit exceeded the highlighted tax and was floored at zero.",
                "closed_book_matched_legacy_not_engine_zero": "The closed-book answer equals legacy_tax_brl while the engine value is 0.00 because of the credit floor.",
                "null_flip_control": "Upstream marks the trajectory is_null_flip_control (export immunity).",
                "post_2026_reference_rates_estimated": "as_of is 2027 or later: reference rates are estimates passed in the prompt, not settled law.",
                "closed_book_unparseable": "The closed-book answer could not be parsed; see finish_reason.",
            },
            "pool": {
                "description": "All T6/T7 items of the k=10 pilot subset recorded on both arms; the displayed examples are a subset.",
                "tally": tally(packed),
                "n_null_flip_control_items": sum(1 for row in packed if "null_flip_control" in row["curation"]["flags"]),
            },
            "displayed": {
                "tally": tally(examples),
                "tally_by_tier": {t: tally([r for r in examples if r["curation"]["tier"] == t]) for t in tiers},
            },
            "disclaimer": "Counts over displayed examples are not a benchmark score. Flags are mechanical readings of engine output and prompt facts, not legal conclusions.",
        },
        "examples": examples,
    }
    return replay, materials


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
    replay, materials = export_replay()
    write_json("duel-replay.json", replay)
    write_json("prompt-materials.json", materials)
    write_json("rate-sensitivity.json", export_rate_sensitivity())
    write_json("scenario-vectors.json", export_scenario_vectors())
    manifest = {
        "schema_version": "1.0.0",
        "generated_at_utc": subprocess.check_output(["date", "-u", "+%Y-%m-%dT%H:%M:%SZ"], text=True).strip(),
        "artifacts": {},
        # Reference files that are not part of the first-paint payload; hash-pinned here all the same.
        "supplementary_artifacts": {
            "prompt-materials.json": {"sha256": sha256(OUT / "prompt-materials.json")},
            "rate-sensitivity.json": {"sha256": sha256(OUT / "rate-sensitivity.json")},
        },
        "vendored_engine": vendored,
    }
    for name in ["presets.json", "evidence.json", "eval-scorecard.json", "duel-replay.json", "scenario-vectors.json"]:
        manifest["artifacts"][name] = {"sha256": sha256(OUT / name)}
    write_json("artifact-manifest.json", manifest)
    print(json.dumps({"ok": True, "artifacts": sorted(manifest["artifacts"])}, indent=2))


if __name__ == "__main__":
    main()
