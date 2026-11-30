#!/usr/bin/env python3
"""Gate: contabench is the only tax engine.

A second production tax engine would show up as statutory arithmetic outside
the vendored engine.  Two lexical signatures are checked in application code
(config ``single_engine.code_roots``, tests excluded) and in any Python file
outside the allowed engine prefixes:

* ``engine.rate-literal`` (error when a tax-named identifier is on the same
  line, warning when one line away, info otherwise): a numeric literal in code (strings and comments
  stripped) equal to a tax rate that the engine artifacts carry --
  ``presets.json`` ``rate_schedule`` values and preset ``facts`` keys ending in
  ``_rate``.  The rate set is read from the artifact; none is typed here.
* ``engine.tax-arithmetic`` (warning): ``*`` or ``/`` applied to an identifier
  naming a tax (cbs, ibs, icms, iss, pis, cofins, ipi, aliquota, taxRate, ...).
  Display code should read ``answer.*`` fields, not recompute them.  Sums of
  engine outputs for display are not flagged.

The scenario lab's hypothetical cash-timing arithmetic (tax due × withholding
share × days × carrying cost) is allowed by the release contract; it trips
neither rule unless it starts using statutory rates.
"""
from __future__ import annotations

import re
import sys
from decimal import Decimal, InvalidOperation
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))
from common import HERE, Finding, base_parser, clip, finish, iter_files, line_of, load_json, read_text, rel  # noqa: E402

GATE = "single-engine"
JS_EXT = {".ts", ".tsx", ".js", ".jsx", ".mjs", ".cjs"}
TEST_RE = re.compile(r"\.(?:test|spec)\.|(?:^|/)__tests__/|(?:^|/)tests?/")
TAX_ID = r"(?:[A-Za-z_$][\w$.]*)?(?:cbs|ibs|icms|iss\b|pis|cofins|ipi\b|aliq|taxRate|tax_rate|imposto|tribut|selectiv|seletiv)[\w$.]*"
ARITH = re.compile(rf"(?i)(?:\b{TAX_ID}(?:\([^()]*\))?\s*[*/]\s*[\w$(.])|(?:[\w$)\]]\s*[*/]\s*{TAX_ID}\b)")
_TAX_WORDS = ["cbs", "ibs", "icms", "iss", "pis", "cofins", "ipi", "aliq", "aliquota", "rate", "tax", "imposto", "tributo", "seletivo", "selective"]
# Word-part match on snake_case / camelCase boundaries, so "generate" or "syntax" do not count as "rate"/"tax".
TAX_CTX = re.compile("|".join(
    rf"(?<![A-Za-z]){w}(?![a-z])|(?<![A-Z]){w.capitalize()}(?![a-z])|(?<![A-Za-z]){w.upper()}(?![A-Za-z])" for w in _TAX_WORDS))
# "CBS/IBS/IS", "PIS/Cofins" in JSX text are labels, not division.
_ACR = r"(?:CBS|IBS|IS|ICMS|ISS|PIS|PASEP|COFINS|IPI|IVA)"
TAX_LABEL = re.compile(rf"(?i)(?<![\w$.]){_ACR}(?:/{_ACR})+(?![\w$(]|\.\w)")
NUM_LIT = re.compile(r"(?<![\w.])(?:\d+\.\d+|\.\d+)(?![\w.])")


def engine_rates(root: Path) -> dict[Decimal, str]:
    p = root / "public" / "data" / "presets.json"
    if not p.is_file():
        return {}
    data = load_json(p)
    out: dict[Decimal, str] = {}

    def add(v, where):
        try:
            d = Decimal(str(v))
        except (InvalidOperation, ValueError):
            return
        if d not in (0, 1) and 0 < d < 1:
            out.setdefault(d.normalize(), where)

    def walk(x, where):
        if isinstance(x, dict):
            for k, v in x.items():
                if isinstance(v, (dict, list)):
                    walk(v, f"{where}.{k}")
                elif k.endswith("_rate") or where.endswith("selective_tax_rates"):
                    add(v, f"{where}.{k}")
    walk(data.get("rate_schedule", {}), "rate_schedule")
    for pr in data.get("presets", []):
        walk(pr.get("facts", {}), f"presets[{pr.get('id')}].facts")
    return out


def strip_js(text: str) -> str:
    """Blank comments and string literals, preserving offsets and newlines."""
    out = list(text)
    i, n = 0, len(text)

    def blank(a, b):
        for k in range(a, b):
            if out[k] != "\n":
                out[k] = " "
    while i < n:
        c = text[i]
        nxt = text[i + 1] if i + 1 < n else ""
        if c == "/" and nxt == "/":
            j = text.find("\n", i)
            j = n if j == -1 else j
            blank(i, j)
            i = j
        elif c == "/" and nxt == "*":
            j = text.find("*/", i + 2)
            j = n if j == -1 else j + 2
            blank(i, j)
            i = j
        elif c in "\"'`":
            j = i + 1
            while j < n and text[j] != c:
                if text[j] == "\\":
                    j += 1
                elif text[j] == "\n" and c != "`":
                    break
                j += 1
            if j < n and text[j] == c:
                blank(i + 1, j)
                i = j + 1
            else:
                i += 1
        else:
            i += 1
    return "".join(out)


def strip_py(text: str) -> str:
    t = re.sub(r'(?s)("""|\'\'\').*?\1', lambda m: re.sub(r"[^\n]", " ", m.group(0)), text)
    t = re.sub(r"#[^\n]*", lambda m: " " * len(m.group(0)), t)
    return re.sub(r"\"[^\"\n]*\"|'[^'\n]*'", lambda m: " " * len(m.group(0)), t)


def run(root: Path, opts=None):
    cfg = load_json(HERE / "config.json")["single_engine"]
    rates = engine_rates(root)
    allowed_py = tuple(cfg["allowed_python_engine_prefixes"])
    findings: list[Finding] = []
    stats = {"code_files_scanned": 0, "engine_rate_values": len(rates)}
    targets: list[tuple[Path, str]] = []
    for p in iter_files(root, include_dirs=cfg["code_roots"]):
        if p.suffix in JS_EXT:
            targets.append((p, "js"))
    for p in iter_files(root):
        r = rel(root, p)
        if p.suffix == ".py" and not r.startswith(allowed_py) and not r.startswith("swarm/"):
            targets.append((p, "py"))
    for p, kind in targets:
        r = rel(root, p)
        if TEST_RE.search(r):
            continue
        text = read_text(p)
        if text is None:
            continue
        stats["code_files_scanned"] += 1
        code = strip_js(text) if kind == "js" else strip_py(text)
        src_lines = text.splitlines()
        code_lines = code.splitlines()
        seen: set[tuple[str, int]] = set()
        for m in NUM_LIT.finditer(code):
            try:
                d = Decimal(m.group(0)).normalize()
            except InvalidOperation:
                continue
            if d in rates:
                ln = line_of(code, m.start())
                if ("r", ln) in seen:
                    continue
                seen.add(("r", ln))
                same = bool(TAX_CTX.search(code_lines[ln - 1]))
                near = bool(TAX_CTX.search("\n".join(code_lines[max(0, ln - 2):ln + 1])))
                if same or near:
                    findings.append(Finding(
                        GATE, "engine.rate-literal", "error" if same else "warning", r, ln,
                        f"literal {m.group(0)} equals engine rate `{rates[d]}` (presets.json) "
                        + ("on a line with a tax-named identifier; rates must come from the generated artifact, never from "
                           "application code" if same else "one line away from a tax-named identifier -- confirm it is not a tax rate"),
                        clip(src_lines[ln - 1])))
                else:
                    findings.append(Finding(GATE, "engine.rate-literal", "info", r, ln,
                                            f"literal {m.group(0)} coincides with engine rate `{rates[d]}` but no tax-named "
                                            "identifier within one line", clip(src_lines[ln - 1])))
        labels = [(x.start(), x.end()) for x in TAX_LABEL.finditer(code)]
        for m in ARITH.finditer(code):
            if any(a <= m.start() < b for a, b in labels):
                continue
            ln = line_of(code, m.start())
            if ("a", ln) in seen:
                continue
            seen.add(("a", ln))
            findings.append(Finding(GATE, "engine.tax-arithmetic", "warning", r, ln,
                                    "multiplication/division on a tax-named identifier outside the vendored engine; display code "
                                    "should read engine output fields", clip(src_lines[ln - 1])))
    if not rates:
        findings.append(Finding(GATE, "engine.rate-literal", "warning", "public/data/presets.json", 0,
                                "no engine rates readable; rate-literal comparison disabled"))
    return findings, stats


def main(argv=None) -> int:
    args = base_parser(__doc__).parse_args(argv)
    findings, extra = run(args.root)
    return finish(GATE, findings, args, extra)


if __name__ == "__main__":
    raise SystemExit(main())
