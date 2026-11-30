#!/usr/bin/env python3
"""Run every compliance gate and print one verdict.

    python3 scripts/compliance/run_all.py                 # dev: errors fail
    python3 scripts/compliance/run_all.py --release       # freeze: provenance gaps are errors too
    python3 scripts/compliance/run_all.py --strict        # warnings fail as well
    python3 scripts/compliance/run_all.py --json --out /tmp/compliance.json

Read-only: nothing in the tree is modified; ``--out`` is the only write and it
goes wherever the caller points it.  Exit code 0 = pass, 1 = gate failure,
2 = a gate crashed (a crashed gate is never a pass).
"""
from __future__ import annotations

import hashlib
import json
import sys
import traceback
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))
import check_forbidden_claims  # noqa: E402
import check_numbers  # noqa: E402
import check_private_marks  # noqa: E402
import check_provenance  # noqa: E402
import check_secrets  # noqa: E402
import check_single_engine  # noqa: E402
from common import (HERE, SEVERITIES, Allowlist, apply_suppressions, base_parser, gate_failed,  # noqa: E402
                    sha256_file, summarize)

GATES = [
    ("secrets", check_secrets),
    ("private-marks", check_private_marks),
    ("forbidden-claims", check_forbidden_claims),
    ("numbers", check_numbers),
    ("single-engine", check_single_engine),
    ("provenance", check_provenance),
]


def gate_source_digest() -> str:
    """One hash over the gate sources + config, so a report names the rules that produced it."""
    h = hashlib.sha256()
    for p in sorted(HERE.glob("*.py")) + sorted(HERE.glob("*.json")):
        if p.name.startswith("test_"):
            continue
        h.update(p.name.encode() + b"\0" + sha256_file(p).encode() + b"\n")
    return h.hexdigest()


def main(argv=None) -> int:
    ap = base_parser(__doc__)
    ap.add_argument("--release", action="store_true", help="freeze mode: provenance gaps become errors")
    ap.add_argument("--upstream", type=Path, default=None, help="contabench checkout for cross-checks")
    ap.add_argument("--only", action="append", default=[], help="run only this gate (repeatable)")
    ap.add_argument("--out", type=Path, default=None, help="also write the JSON report to this path")
    ap.add_argument("--max-print", type=int, default=40, help="max findings printed per gate in text mode")
    args = ap.parse_args(argv)
    root = args.root.resolve()
    allow = Allowlist(args.allowlist)
    opts = {"release": args.release, "upstream": args.upstream}
    report = {"root": str(root), "mode": "release" if args.release else "dev", "strict": args.strict,
              "gate_source_sha256": gate_source_digest(), "allowlist_entries": len(allow.entries), "gates": []}
    crashed = failed = False
    for name, mod in GATES:
        if args.only and name not in args.only:
            continue
        try:
            findings, extra = mod.run(root, opts)
            findings = apply_suppressions(findings, root, allow)
            findings.sort(key=lambda f: (SEVERITIES.index(f.severity), f.path, f.line, f.rule))
            g_failed = gate_failed(findings, args.strict)
            report["gates"].append({"gate": name, "status": "fail" if g_failed else "pass", "counts": summarize(findings),
                                    "extra": extra, "findings": [f.to_dict() for f in findings]})
            failed |= g_failed
            if not args.json:
                c = summarize(findings)
                print(f"[{name}] {'FAIL' if g_failed else 'PASS'}  errors={c['error']} warnings={c['warning']} info={c['info']}")
                shown = [f for f in findings if f.severity != "info" or args.show_info]
                for f in shown[: args.max_print]:
                    print(f.render())
                if len(shown) > args.max_print:
                    print(f"  … {len(shown) - args.max_print} more (use --max-print or --json)")
        except Exception:  # a crashed gate must fail loudly, never pass silently
            crashed = True
            tb = traceback.format_exc()
            report["gates"].append({"gate": name, "status": "crash", "traceback": tb})
            if not args.json:
                print(f"[{name}] CRASH\n{tb}")
    report["status"] = "crash" if crashed else ("fail" if failed else "pass")
    totals = {s: sum(g.get("counts", {}).get(s, 0) for g in report["gates"]) for s in SEVERITIES}
    report["totals"] = totals
    if args.json:
        json.dump(report, sys.stdout, ensure_ascii=False, indent=2)
        sys.stdout.write("\n")
    else:
        print(f"\ncompliance: {report['status'].upper()}  mode={report['mode']} strict={args.strict}  "
              f"errors={totals['error']} warnings={totals['warning']} info={totals['info']}  "
              f"gates_sha256={report['gate_source_sha256'][:16]}")
    if args.out:
        args.out.write_text(json.dumps(report, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
    return 2 if crashed else (1 if failed else 0)


if __name__ == "__main__":
    raise SystemExit(main())
