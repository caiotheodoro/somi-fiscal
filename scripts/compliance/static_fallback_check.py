#!/usr/bin/env python3
"""Static-fallback and payload-budget gate for Somi Fiscal.

Read-only, stdlib-only. It never computes tax: it checks that the artifacts
generated from contabench (the only tax engine) are intact, complete enough to
serve every Layer-0 screen with no network call, and small enough to ship.

    python3 scripts/compliance/static_fallback_check.py              # static checks
    python3 scripts/compliance/static_fallback_check.py --json out.json
    python3 scripts/compliance/static_fallback_check.py --build-dir .next
    python3 scripts/compliance/static_fallback_check.py --url https://host  # deployed probe

Exit code 0 = no FAIL (WARN allowed unless --strict); 1 = at least one FAIL.
Budgets are documented in validation/performance-plan.md.
"""

from __future__ import annotations

import argparse
import gzip
import hashlib
import json
import re
import sys
import time
import urllib.error
import urllib.request
from decimal import ROUND_HALF_EVEN, ROUND_HALF_UP, Decimal
from pathlib import Path
from typing import Any

ROOT = Path(__file__).resolve().parents[2]
DATA = ROOT / "public" / "data"
ARTIFACTS = ["presets.json", "evidence.json", "eval-scorecard.json", "duel-replay.json", "scenario-vectors.json"]

# Budgets (bytes). Headroom over the 2026-11-30 measurement, see performance-plan.md section 3.
BUDGET_RAW_EACH = 200_000
BUDGET_GZIP_EACH = 25_000
BUDGET_GZIP_TOTAL = 40_000
BUDGET_ROUTE_JS_GZIP = 170_000  # per-chunk ceiling for client JS in .next/static/chunks
BUDGET_TOTAL_JS_GZIP = 450_000
BUDGET_TTFB_WARM_MS = 800
BUDGET_TTFB_COLD_MS = 3000

MONEY = re.compile(r"^-?\d+\.\d{2}$")
YEARS = list(range(2025, 2034))
CENT = Decimal("0.01")

results: list[dict[str, Any]] = []


def record(level: str, check: str, detail: str, **extra: Any) -> None:
    results.append({"level": level, "check": check, "detail": detail, **extra})


def ok(check: str, detail: str, **extra: Any) -> None:
    record("PASS", check, detail, **extra)


def fail(check: str, detail: str, **extra: Any) -> None:
    record("FAIL", check, detail, **extra)


def warn(check: str, detail: str, **extra: Any) -> None:
    record("WARN", check, detail, **extra)


def sha256_bytes(b: bytes) -> str:
    return hashlib.sha256(b).hexdigest()


def load(name: str) -> Any | None:
    try:
        return json.loads((DATA / name).read_bytes())
    except (OSError, ValueError) as exc:
        fail("artifact.parse", f"{name}: {exc}")
        return None


# ---------------------------------------------------------------- integrity
def check_manifest() -> dict[str, Any] | None:
    manifest = load("artifact-manifest.json")
    if manifest is None:
        return None
    listed = manifest.get("artifacts", {})
    supplementary = manifest.get("supplementary_artifacts", {})
    listed_all = {**listed, **supplementary}
    missing = [n for n in ARTIFACTS if n not in listed]
    if missing:
        fail("manifest.coverage", f"not listed in manifest: {missing}")
    bad = []
    for name, meta in listed_all.items():
        path = DATA / name
        if not path.is_file():
            bad.append(f"{name}: missing on disk")
            continue
        got = sha256_bytes(path.read_bytes())
        if got != meta.get("sha256"):
            bad.append(f"{name}: disk {got[:12]} != manifest {str(meta.get('sha256'))[:12]}")
    if bad:
        fail("manifest.sha256", "; ".join(bad))
    elif not missing:
        ok("manifest.sha256", f"{len(listed_all)} artifacts match artifact-manifest.json")
    unlisted = sorted(p.name for p in DATA.glob("*.json") if p.name not in listed_all and p.name != "artifact-manifest.json")
    if unlisted:
        warn("manifest.unlisted", f"public/data files not hash-pinned by the manifest: {unlisted}")
    return manifest


def check_vendored(manifest: dict[str, Any]) -> None:
    bad = []
    files = manifest.get("vendored_engine", {}).get("copied_files", [])
    for f in files:
        path = ROOT / f["dest"]
        if not path.is_file():
            bad.append(f"{f['dest']}: missing")
        elif sha256_bytes(path.read_bytes()) != f["sha256"]:
            bad.append(f"{f['dest']}: sha256 drift")
    if bad:
        fail("engine.vendored_sha256", "; ".join(bad))
    else:
        ok("engine.vendored_sha256", f"{len(files)} vendored contabench files match manifest hashes")


def check_engine_identity(manifest: dict[str, Any], presets: Any, evidence: Any) -> None:
    commits = {
        "manifest": manifest.get("vendored_engine", {}).get("engine", {}).get("commit"),
        "presets": (presets or {}).get("engine", {}).get("commit"),
        "evidence": (evidence or {}).get("engine", {}).get("commit"),
    }
    repos = {
        manifest.get("vendored_engine", {}).get("engine", {}).get("repo"),
        (presets or {}).get("engine", {}).get("repo"),
        (evidence or {}).get("engine", {}).get("repo"),
    }
    if len(set(commits.values())) != 1 or None in commits.values():
        fail("engine.single_commit", f"engine commit differs across artifacts: {commits}")
    elif repos != {"caiotheodoro/contabench"}:
        fail("engine.single_source", f"engine repo is not solely contabench: {sorted(map(str, repos))}")
    else:
        ok("engine.single_commit", f"all artifacts pin caiotheodoro/contabench@{commits['manifest']}")
    contract_path = ROOT / "contracts" / "release-contract.json"
    if contract_path.is_file():
        short = json.loads(contract_path.read_text()).get("engine_source", {}).get("commit", "")
        if short and not str(commits["manifest"]).startswith(short):
            fail("engine.contract_commit", f"release contract pins {short}, artifacts pin {commits['manifest']}")
        else:
            ok("engine.contract_commit", f"release contract commit prefix {short} matches")


# ------------------------------------------------------------- completeness
def check_presets(presets: Any) -> None:
    if not presets:
        return
    problems: list[str] = []
    plist = presets.get("presets", [])
    if presets.get("years") != YEARS:
        problems.append(f"years != 2025..2033: {presets.get('years')}")
    if not plist:
        problems.append("no presets")
    n_rows = n_nodes = 0
    for p in plist:
        pid = p.get("id", "?")
        rows = p.get("rows", [])
        if [r.get("year") for r in rows] != YEARS:
            problems.append(f"{pid}: rows do not cover 2025..2033 in order")
        for r in rows:
            n_rows += 1
            y = r.get("year")
            ans = r.get("answer", {})
            for k, v in ans.items():
                if k.endswith("_brl") and not (isinstance(v, str) and MONEY.match(v)):
                    problems.append(f"{pid}/{y}: {k}={v!r} is not a 2-decimal string")
            dag = r.get("proof_dag", [])
            if not dag:
                problems.append(f"{pid}/{y}: empty proof_dag")
            for node in dag:
                n_nodes += 1
                if not node.get("citation") or not node.get("rule_id"):
                    problems.append(f"{pid}/{y}: proof node without citation/rule_id")
            cov = r.get("coverage", {})
            if not cov.get("scope_note") or not cov.get("cbs_ibs_is_arithmetic") or not cov.get("legacy_tax_arithmetic"):
                problems.append(f"{pid}/{y}: coverage labels incomplete")
            label = cov.get("post_2026_reference_rates", "")
            if isinstance(y, int) and y >= 2027 and "estimada" not in label.lower():
                problems.append(f"{pid}/{y}: post-2026 rate not labelled as estimate ({label!r})")
    sched = presets.get("rate_schedule", {})
    if "est" not in str(sched.get("label", "")) or not sched.get("schedule_id"):
        problems.append(f"rate_schedule is not an explicitly labelled estimate: {sched.get('label')!r}")
    if problems:
        fail("presets.layer0_complete", f"{len(problems)} problem(s): " + "; ".join(problems[:8]))
    else:
        ok(
            "presets.layer0_complete",
            f"{len(plist)} presets x {len(YEARS)} years = {n_rows} rows; {n_nodes} proof nodes all cited; "
            "money is 2-decimal strings; 2027+ rows labelled estimate",
        )


def check_evidence(evidence: Any) -> None:
    if not evidence:
        return
    r = evidence.get("rfb_receipt", {})
    need = ["mode", "n_compared", "n_discrepancies", "n_vectors", "not_covered", "negative_control", "sha256", "rfb_commit_sha"]
    missing = [k for k in need if k not in r]
    if missing:
        fail("evidence.receipt_fields", f"rfb_receipt missing {missing}")
    elif not r["not_covered"]:
        fail("evidence.receipt_scope", "rfb_receipt.not_covered is empty; 'Conferido com Receita' would be unscoped")
    else:
        ok(
            "evidence.receipt_fields",
            f"receipt mode={r['mode']} compared={r['n_compared']}/{r['n_vectors']} discrepancies={r['n_discrepancies']} "
            f"not_covered={len(r['not_covered'])} items",
        )
    card = evidence.get("baseline_measurement_card", {})
    if not card.get("sha256") or not card.get("arms"):
        fail("evidence.measurement_card", "baseline_measurement_card missing sha256/arms")
    else:
        ok("evidence.measurement_card", f"{len(card['arms'])} floor arms, split={card.get('split')}, sha256 pinned")


def check_replay_and_scorecard(replay: Any, scorecard: Any) -> None:
    if replay:
        ex = replay.get("examples", [])
        problems = []
        if "not_live" not in str(replay.get("status", "")):
            problems.append(f"status does not disclose recorded/not-live: {replay.get('status')!r}")
        if not ex:
            problems.append("no examples")
        for e in ex:
            for k in ("task_id", "prompt_pt", "ground_truth", "proof_dag", "closed_book", "oracle_statute"):
                if k not in e:
                    problems.append(f"{e.get('task_id', '?')}: missing {k}")
            for arm in ("closed_book", "oracle_statute"):
                if not (e.get(arm) or {}).get("prompt_sha256"):
                    problems.append(f"{e.get('task_id', '?')}/{arm}: no prompt_sha256")
        if problems:
            fail("duel.replay_first", "; ".join(problems[:6]))
        else:
            ok("duel.replay_first", f"{len(ex)} recorded examples, status={replay['status']}, both arms carry prompt_sha256")
    if scorecard:
        rows = scorecard.get("rows", [])
        problems = []
        if not scorecard.get("warning") or "pilot" not in str(scorecard.get("status", "")):
            problems.append("missing pilot status/warning")
        for row in rows:
            if not row.get("sha256") or not row.get("artifact"):
                problems.append(f"{row.get('arm')}: row not traceable to an artifact hash")
            if row.get("split") == "test":
                problems.append(f"{row.get('arm')}: test split row in a pilot scorecard")
        if not rows:
            problems.append("no rows")
        if problems:
            fail("scorecard.traceable", "; ".join(problems[:6]))
        else:
            ok("scorecard.traceable", f"{len(rows)} rows each with artifact path + sha256; status={scorecard['status']}")


def check_scenario_vectors(vectors: Any) -> None:
    """Cash-timing arithmetic only (not tax). Recompute like the exporter and flag half-cent ties."""
    if not vectors:
        return
    if "not a statement that split payment is in force" not in str(vectors.get("warning", "")):
        fail("scenario.disclaimer", "scenario-vectors.json lost its hypothetical-only warning")
    else:
        ok("scenario.disclaimer", "hypothetical-only warning present")
    bad, ties = [], []
    for v in vectors.get("vectors", []):
        i, e = v["input"], v["expected"]
        daily = Decimal(i["daily_carrying_cost_rate"])
        exact = {"withheld_brl": Decimal(i["tax_due_brl"]) * Decimal(i["withholding_pct"])}
        w = exact["withheld_brl"].quantize(CENT, ROUND_HALF_EVEN)
        exact["settlement_float_cost_brl"] = w * daily * i["settlement_lag_days"]
        exact["credit_recovery_cost_brl"] = w * daily * i["credit_recovery_lag_days"]
        got = {k: str(x.quantize(CENT, ROUND_HALF_EVEN)) for k, x in exact.items()}
        got["total_timing_cost_brl"] = str(Decimal(got["settlement_float_cost_brl"]) + Decimal(got["credit_recovery_cost_brl"]))
        for k, val in got.items():
            if e.get(k) != val:
                bad.append(f"{v['id']}.{k}: expected {e.get(k)} recomputed {val}")
        for k, x in exact.items():
            if x.quantize(CENT, ROUND_HALF_EVEN) != x.quantize(CENT, ROUND_HALF_UP):
                ties.append(f"{v['id']}.{k}: exact {x} -> half-even {x.quantize(CENT, ROUND_HALF_EVEN)} vs half-up {x.quantize(CENT, ROUND_HALF_UP)}")
    if bad:
        fail("scenario.vectors_self_consistent", "; ".join(bad[:5]))
    else:
        ok("scenario.vectors_self_consistent", f"{len(vectors.get('vectors', []))} vectors recompute under ROUND_HALF_EVEN")
    if ties:
        warn(
            "scenario.rounding_tie",
            "half-cent tie(s): a Math.round (half-up) TypeScript implementation will disagree with the exported expectation: "
            + "; ".join(ties),
        )


# ------------------------------------------------------------------ budgets
def check_sizes() -> dict[str, dict[str, int]]:
    sizes: dict[str, dict[str, int]] = {}
    over = []
    for name in ARTIFACTS + ["artifact-manifest.json"]:
        path = DATA / name
        if not path.is_file():
            continue
        raw = path.read_bytes()
        minified = json.dumps(json.loads(raw), ensure_ascii=False, separators=(",", ":")).encode()
        sizes[name] = {
            "raw": len(raw),
            "gzip": len(gzip.compress(raw, 9, mtime=0)),
            "minified": len(minified),
            "minified_gzip": len(gzip.compress(minified, 9, mtime=0)),
        }
        if sizes[name]["raw"] > BUDGET_RAW_EACH:
            over.append(f"{name} raw {sizes[name]['raw']} > {BUDGET_RAW_EACH}")
        if sizes[name]["gzip"] > BUDGET_GZIP_EACH:
            over.append(f"{name} gzip {sizes[name]['gzip']} > {BUDGET_GZIP_EACH}")
    total_gz = sum(s["gzip"] for s in sizes.values())
    total_raw = sum(s["raw"] for s in sizes.values())
    if total_gz > BUDGET_GZIP_TOTAL:
        over.append(f"total gzip {total_gz} > {BUDGET_GZIP_TOTAL}")
    if over:
        fail("budget.static_payload", "; ".join(over), sizes=sizes)
    else:
        ok("budget.static_payload", f"total raw {total_raw} B, gzip {total_gz} B (budget {BUDGET_GZIP_TOTAL} B)", sizes=sizes)
    return sizes


# ------------------------------------------------------- source-level floor
SRC_EXT = {".ts", ".tsx", ".js", ".jsx", ".mjs"}
NET_PATTERNS = {
    "fetch": re.compile(r"\bfetch\s*\("),
    "XMLHttpRequest": re.compile(r"\bXMLHttpRequest\b"),
    "WebSocket/EventSource": re.compile(r"\bnew\s+(WebSocket|EventSource)\b"),
    "sendBeacon": re.compile(r"\bsendBeacon\s*\("),
}
REMOTE_ASSET = re.compile(r"""["'(]\s*(https?:)?//(fonts\.googleapis\.com|fonts\.gstatic\.com|cdn\.[\w.-]+|unpkg\.com|cdnjs\.[\w.-]+)""")
GOOGLE_FONT = re.compile(r"""from\s+["']next/font/google["']""")


def check_source() -> None:
    data_ts = ROOT / "src" / "lib" / "data.ts"
    if not data_ts.is_file():
        fail("source.static_imports", "src/lib/data.ts missing")
    else:
        text = data_ts.read_text(encoding="utf-8")
        missing = [n for n in ARTIFACTS if f"public/data/{n}" not in text]
        if missing:
            fail("source.static_imports", f"src/lib/data.ts does not statically import {missing}")
        elif any(p.search(text) for p in NET_PATTERNS.values()):
            fail("source.static_imports", "src/lib/data.ts performs a network call; the floor must be build-time imports")
        else:
            ok("source.static_imports", "src/lib/data.ts statically imports all 5 artifacts; no network call")
    net: list[str] = []
    remote: list[str] = []
    n_files = 0
    src = ROOT / "src"
    for path in sorted(src.rglob("*")) if src.is_dir() else []:
        if path.suffix not in SRC_EXT or not path.is_file():
            continue
        n_files += 1
        rel = path.relative_to(ROOT)
        for lineno, line in enumerate(path.read_text(encoding="utf-8", errors="replace").splitlines(), 1):
            for label, pat in NET_PATTERNS.items():
                if pat.search(line):
                    net.append(f"{rel}:{lineno} {label}")
            if REMOTE_ASSET.search(line) or GOOGLE_FONT.search(line):
                remote.append(f"{rel}:{lineno}")
    if net:
        warn(
            "source.runtime_network",
            f"{len(net)} runtime network call site(s); each needs a static fallback path and an e2e offline test: " + "; ".join(net[:12]),
            sites=net,
        )
    else:
        ok("source.runtime_network", f"no fetch/XHR/WebSocket/sendBeacon in {n_files} src files")
    if remote:
        warn("source.remote_assets", "third-party asset/font origin referenced (blocks offline first paint): " + "; ".join(remote[:12]))
    else:
        ok("source.remote_assets", f"no third-party asset or next/font/google reference in {n_files} src files")


# ----------------------------------------------------------- optional build
def check_build(build_dir: Path) -> None:
    chunks = build_dir / "static" / "chunks"
    if not chunks.is_dir():
        warn("build.present", f"{chunks} not found; bundle budgets not measured")
        return
    rows = []
    for p in sorted(chunks.rglob("*.js")):
        b = p.read_bytes()
        rows.append((len(gzip.compress(b, 9, mtime=0)), len(b), str(p.relative_to(build_dir))))
    rows.sort(reverse=True)
    total = sum(r[0] for r in rows)
    top = [{"file": r[2], "raw": r[1], "gzip": r[0]} for r in rows[:8]]
    over = [f"{r[2]} gzip {r[0]}" for r in rows if r[0] > BUDGET_ROUTE_JS_GZIP]
    if over or total > BUDGET_TOTAL_JS_GZIP:
        fail("build.js_budget", f"total gzip {total} (budget {BUDGET_TOTAL_JS_GZIP}); oversized: {over}", top=top)
    else:
        ok("build.js_budget", f"{len(rows)} chunks, total gzip {total} B, largest {rows[0][0] if rows else 0} B", top=top)
    # Standalone output does not copy public/ or .next/static on its own.
    standalone = build_dir / "standalone"
    if standalone.is_dir():
        if (standalone / "public" / "data" / "artifact-manifest.json").is_file() and (standalone / ".next" / "static").is_dir():
            ok("build.standalone_assets", "standalone bundle contains public/data and .next/static")
        else:
            warn("build.standalone_assets", "standalone bundle lacks public/ and/or .next/static; copy them before `node server.js`")


# ---------------------------------------------------------- optional deploy
def _get(url: str, timeout: float) -> tuple[int, bytes, dict[str, str], float]:
    req = urllib.request.Request(url, headers={"User-Agent": "somi-static-fallback-check/1", "Accept-Encoding": "identity"})
    t0 = time.perf_counter()
    try:
        with urllib.request.urlopen(req, timeout=timeout) as resp:
            first = resp.read(1)
            ttfb = (time.perf_counter() - t0) * 1000
            body = first + resp.read()
            return resp.status, body, {k.lower(): v for k, v in resp.headers.items()}, ttfb
    except urllib.error.HTTPError as exc:
        return exc.code, b"", {}, (time.perf_counter() - t0) * 1000


def check_url(base: str, samples: int, timeout: float) -> None:
    base = base.rstrip("/")
    try:
        status, body, headers, cold = _get(base + "/", timeout)
    except (urllib.error.URLError, OSError) as exc:
        fail("deploy.reachable", f"{base}/: {exc}")
        return
    if status != 200:
        fail("deploy.zero_login", f"GET / -> {status} (must be 200 with no auth)")
        return
    warm = sorted(_get(base + "/", timeout)[3] for _ in range(samples))
    p50 = warm[len(warm) // 2] if warm else None
    measure = {"first_request_ttfb_ms": round(cold, 1), "warm_ttfb_ms_sorted": [round(x, 1) for x in warm], "html_bytes": len(body)}
    over = []
    if cold > BUDGET_TTFB_COLD_MS:
        over.append(f"first-request TTFB {cold:.0f} ms > {BUDGET_TTFB_COLD_MS}")
    if p50 is not None and p50 > BUDGET_TTFB_WARM_MS:
        over.append(f"warm p50 TTFB {p50:.0f} ms > {BUDGET_TTFB_WARM_MS}")
    (fail if over else ok)(
        "deploy.ttfb",
        "; ".join(over) if over else f"first {cold:.0f} ms, warm p50 {p50:.0f} ms over {samples} samples (single vantage point)",
        measure=measure,
    )
    if "x-powered-by" in headers:
        warn("deploy.headers", "x-powered-by header present")
    # The HTML floor: the first preset label must be in server-rendered HTML (works with JS disabled / API down).
    presets = load("presets.json") or {}
    labels = [p.get("label", "") for p in presets.get("presets", [])]
    html = body.decode("utf-8", errors="replace")
    import html as _html

    plain = _html.unescape(html)
    hit = [lbl for lbl in labels if lbl and lbl in plain]
    if hit:
        ok("deploy.ssr_floor", f"{len(hit)}/{len(labels)} preset labels present in initial HTML without JS")
    else:
        warn("deploy.ssr_floor", "no preset label in initial HTML; first paint depends on client JS")
    manifest = load("artifact-manifest.json") or {}
    drift = []
    for name, meta in {**manifest.get("artifacts", {}), **manifest.get("supplementary_artifacts", {})}.items():
        try:
            s, b, _, _ = _get(f"{base}/data/{name}", timeout)
        except (urllib.error.URLError, OSError) as exc:
            drift.append(f"{name}: {exc}")
            continue
        if s != 200:
            drift.append(f"{name}: HTTP {s}")
        elif sha256_bytes(b) != meta["sha256"]:
            drift.append(f"{name}: served sha256 {sha256_bytes(b)[:12]} != manifest {meta['sha256'][:12]}")
    if drift:
        fail("deploy.artifact_parity", "; ".join(drift))
    else:
        ok("deploy.artifact_parity", f"{len(manifest.get('artifacts', {})) + len(manifest.get('supplementary_artifacts', {}))} served /data/*.json files byte-identical to the local manifest")


def main() -> int:
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument("--json", type=Path, help="write the full result list to this path")
    ap.add_argument("--build-dir", type=Path, help="Next build dir (e.g. .next) to measure client JS")
    ap.add_argument("--url", help="deployed base URL to probe (zero-login, TTFB, artifact parity)")
    ap.add_argument("--samples", type=int, default=5, help="warm TTFB samples for --url")
    ap.add_argument("--timeout", type=float, default=15.0)
    ap.add_argument("--strict", action="store_true", help="treat WARN as failure")
    args = ap.parse_args()

    manifest = check_manifest()
    presets, evidence = load("presets.json"), load("evidence.json")
    replay, scorecard, vectors = load("duel-replay.json"), load("eval-scorecard.json"), load("scenario-vectors.json")
    if manifest:
        check_vendored(manifest)
        check_engine_identity(manifest, presets, evidence)
    check_presets(presets)
    check_evidence(evidence)
    check_replay_and_scorecard(replay, scorecard)
    check_scenario_vectors(vectors)
    check_sizes()
    check_source()
    if args.build_dir:
        check_build(args.build_dir if args.build_dir.is_absolute() else ROOT / args.build_dir)
    if args.url:
        check_url(args.url, args.samples, args.timeout)

    counts = {lvl: sum(1 for r in results if r["level"] == lvl) for lvl in ("PASS", "WARN", "FAIL")}
    for r in results:
        print(f"[{r['level']}] {r['check']}: {r['detail']}")
    print(f"\nsummary: {counts['PASS']} pass, {counts['WARN']} warn, {counts['FAIL']} fail")
    if args.json:
        args.json.write_text(json.dumps({"summary": counts, "results": results}, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
    return 1 if counts["FAIL"] or (args.strict and counts["WARN"]) else 0


if __name__ == "__main__":
    sys.exit(main())
