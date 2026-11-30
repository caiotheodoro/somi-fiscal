#!/usr/bin/env python3
"""Gate: nothing private leaks into the submission.

Checks, over every text file outside this directory:

* private marks (config.json ``private_marks``; negated policy sentences such
  as "No ... Avenza marks" are downgraded to info);
* identity: CNPJs must sit in the synthetic ``99.xxx.xxx`` block with valid
  check digits; check-digit-valid CPFs and non-allowlisted e-mail addresses are
  warnings;
* machine-local absolute paths (``/home/<user>``, ``/Users/<user>``,
  ``C:\\Users``) -- warning in shipped files, info in dev tooling;
* held-out benchmark material: any ``split`` / ``task_id`` in ``public/``
  pointing at a contamination-sensitive split (config ``heldout_splits``);
* AI-attribution trailers.
"""
from __future__ import annotations

import re
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))
from common import (HERE, Finding, base_parser, clip, finish, is_negated, iter_files, line_of,  # noqa: E402
                    load_json, read_text, rel, sentence_window)

GATE = "private-marks"
SELF_PREFIX = "scripts/compliance"
SKIP_FILES = {"package-lock.json"}

CNPJ_RE = re.compile(r"(?<![\d.])(\d{2})\.(\d{3})\.(\d{3})/(\d{4})-(\d{2})(?!\d)")
CNPJ_KEY_RE = re.compile(r"(?i)[\"']?\bcnpj\w*[\"']?\s*[:=]\s*[\"'](\d{14})[\"']")
CPF_RE = re.compile(r"(?<![\d.])(\d{3})\.(\d{3})\.(\d{3})-(\d{2})(?![\d/])")
EMAIL_RE = re.compile(r"\b[A-Za-z0-9._%+\-]+@((?:[A-Za-z0-9\-]+\.)+[A-Za-z]{2,})\b")
ABS_PATH_RE = re.compile(r"(?:/home/[a-z_][a-z0-9_\-]*|/Users/[A-Za-z0-9._\-]+|[A-Z]:\\\\?Users\\\\?[A-Za-z0-9._\-]+)(?=[/\\\"'\s)]|$)")
AI_ATTR_RE = re.compile(
    r"(?im)^\s*co-authored-by:.*\b(claude|devin|copilot|chatgpt|gpt-\d|gemini|cursor|codex)\b.*$"
    r"|generated (?:with|by) \[?(?:claude code|devin|chatgpt|copilot|cursor)\b|🤖 generated")


def cnpj_valid(d: str) -> bool:
    if len(d) != 14 or len(set(d)) == 1:
        return False
    def dv(base: str, weights):
        r = sum(int(c) * w for c, w in zip(base, weights)) % 11
        return "0" if r < 2 else str(11 - r)
    d1 = dv(d[:12], [5, 4, 3, 2, 9, 8, 7, 6, 5, 4, 3, 2])
    d2 = dv(d[:12] + d1, [6, 5, 4, 3, 2, 9, 8, 7, 6, 5, 4, 3, 2])
    return d[12:] == d1 + d2


def cpf_valid(d: str) -> bool:
    if len(d) != 11 or len(set(d)) == 1:
        return False
    def dv(base: str):
        r = (sum(int(c) * w for c, w in zip(base, range(len(base) + 1, 1, -1))) * 10) % 11
        return str(r % 10)
    d1 = dv(d[:9])
    return d[9:] == d1 + dv(d[:9] + d1)


def run(root: Path, opts=None):
    cfg = load_json(HERE / "config.json")
    marks = [(m["id"], re.compile(m["pattern"], re.IGNORECASE), m.get("severity", "error"), m.get("why", ""))
             for m in cfg["private_marks"]]
    dev_prefixes = tuple(cfg["dev_tooling_prefixes"])
    ok_domains = tuple(cfg["allowed_email_domains"])
    heldout = cfg["heldout_splits"]
    heldout_re = re.compile(
        r"[\"'](?:split|task_id|id)[\"']\s*:\s*[\"']((?:%s)[^\"']*)[\"']" % "|".join(re.escape(h) for h in heldout)
        + r"|[\"']task_id[\"']\s*:\s*[\"']((?:test|heldout|val_cal)_[^\"']*)[\"']")
    findings: list[Finding] = []
    stats = {"files_scanned": 0, "cnpj_seen": 0, "cnpj_synthetic_valid": 0}
    for p in iter_files(root, exclude_prefixes=(SELF_PREFIX,)):
        r = rel(root, p)
        if p.name in SKIP_FILES:
            continue
        text = read_text(p)
        if text is None:
            continue
        stats["files_scanned"] += 1
        is_dev = r.startswith(dev_prefixes)

        for mid, rx, sev, why in marks:
            for m in rx.finditer(text):
                before, sent = sentence_window(text, m.start(), m.end())
                neg = is_negated(before)
                findings.append(Finding(GATE, f"private.mark.{mid}", "info" if neg else sev, r,
                                        line_of(text, m.start()),
                                        ("negated policy mention of private mark" if neg else f"private mark present ({why})"),
                                        clip(sent)))

        cn_hits = [(m.start(), "".join(m.groups())) for m in CNPJ_RE.finditer(text)]
        cn_hits += [(m.start(1), m.group(1)) for m in CNPJ_KEY_RE.finditer(text)]
        for pos, digits in cn_hits:
            stats["cnpj_seen"] += 1
            ln = line_of(text, pos)
            masked = f"{digits[:2]}.***.***/{digits[8:12]}-**"
            if not digits.startswith("99"):
                findings.append(Finding(GATE, "identity.cnpj-outside-synthetic-block", "error", r, ln,
                                        "CNPJ outside the reserved synthetic 99.xxx.xxx block (possible real taxpayer)", masked))
            elif not cnpj_valid(digits):
                findings.append(Finding(GATE, "identity.cnpj-bad-check-digit", "warning", r, ln,
                                        "synthetic-block CNPJ fails check-digit validation", masked))
            else:
                stats["cnpj_synthetic_valid"] += 1
        for m in CPF_RE.finditer(text):
            if cpf_valid("".join(m.groups())):
                findings.append(Finding(GATE, "identity.cpf", "warning", r, line_of(text, m.start()),
                                        "check-digit-valid CPF (natural-person identifier)", f"{m.group(1)}.***.***-**"))
        for m in EMAIL_RE.finditer(text):
            dom = m.group(1).lower()
            if dom.endswith(ok_domains) or re.search(r"\.(png|jpg|svg|json|ts|tsx|js|py|md)$", dom):
                continue
            findings.append(Finding(GATE, "identity.email", "info" if is_dev else "warning", r, line_of(text, m.start()),
                                    "e-mail address in tree", "***@" + dom))
        seen_lines: set[int] = set()
        for m in ABS_PATH_RE.finditer(text):
            ln = line_of(text, m.start())
            if ln in seen_lines:
                continue
            seen_lines.add(ln)
            findings.append(Finding(GATE, "private.absolute-path", "info" if r.startswith("swarm/") else "warning", r, ln,
                                    "machine-local absolute path (breaks reproducibility, leaks host layout)", m.group(0)))
        for m in AI_ATTR_RE.finditer(text):
            findings.append(Finding(GATE, "private.ai-attribution", "warning", r, line_of(text, m.start()),
                                    "AI attribution line", clip(m.group(0))))
        if r.startswith("public/") and p.suffix == ".json":
            for m in heldout_re.finditer(text):
                findings.append(Finding(GATE, "private.heldout-split", "error", r, line_of(text, m.start()),
                                        "contamination-sensitive benchmark split referenced in a shipped artifact",
                                        clip(m.group(0))))
    return findings, stats


def main(argv=None) -> int:
    args = base_parser(__doc__).parse_args(argv)
    findings, extra = run(args.root)
    return finish(GATE, findings, args, extra)


if __name__ == "__main__":
    raise SystemExit(main())
