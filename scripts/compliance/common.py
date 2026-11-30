"""Shared plumbing for the Somi Fiscal compliance gates (Python stdlib only).

Every gate is read-only: it walks the working tree (not ``git ls-files`` --
the tree may be untracked during assembly), emits ``Finding`` records and never
modifies a file.  Severity levels:

* ``error``   -- blocks release (non-zero exit).
* ``warning`` -- blocks only with ``--strict``.
* ``info``    -- recorded for reviewers (e.g. a forbidden phrase that appears
  in a negated policy sentence such as "no 75%-per-invoice claim").

Suppression is explicit and auditable: either an inline pragma
``compliance-allow: <rule-id> <reason>`` on the same or the preceding line, or
an entry in ``scripts/compliance/allowlist.json``.  Suppressed findings are
still reported, at ``info`` level, with ``suppressed_by`` set.
"""
from __future__ import annotations

import argparse
import dataclasses
import hashlib
import json
import os
import re
import sys
from pathlib import Path
from typing import Iterable, Iterator, Sequence

HERE = Path(__file__).resolve().parent
DEFAULT_ROOT = HERE.parent.parent

SEVERITIES = ("error", "warning", "info")

# Directories never scanned (third-party, build output, VCS internals).
PRUNE_DIRS = {
    ".git", "node_modules", ".next", "out", ".vercel", "coverage",
    "playwright-report", "test-results", "__pycache__", ".pytest_cache",
    ".venv", "venv", ".turbo", "dist", "build",
}
BINARY_EXT = {
    ".png", ".jpg", ".jpeg", ".gif", ".webp", ".ico", ".pdf", ".woff", ".woff2",
    ".ttf", ".otf", ".eot", ".mp4", ".webm", ".mov", ".mp3", ".wav", ".zip",
    ".gz", ".tgz", ".pyc", ".wasm", ".xlsx", ".avif",
}
MAX_TEXT_BYTES = 8 * 1024 * 1024

PRAGMA_RE = re.compile(r"compliance-allow:\s*([A-Za-z0-9_.\-*]+)")

# Words that turn a forbidden phrase into a policy statement about not saying it.
NEGATION_RE = re.compile(
    r"\b(no|not|never|non|without|forbid\w*|prohibit\w*|avoid\w*|don't|doesn't|do not|does not|"
    r"must not|cannot|can't|isn't|is not|banned|reject\w*|refus\w*|defect\w*|rather than|instead of|"
    r"em vez de|ao inv[ée]s de|"
    r"n[ãa]o|nunca|jamais|sem|nenhum\w*|proib\w*|vedad\w*|evit\w*|tampouco|nem)\b",
    re.IGNORECASE,
)


@dataclasses.dataclass
class Finding:
    gate: str
    rule: str
    severity: str
    path: str
    line: int
    message: str
    excerpt: str = ""
    suppressed_by: str = ""

    def to_dict(self) -> dict:
        return dataclasses.asdict(self)

    def render(self) -> str:
        loc = f"{self.path}:{self.line}" if self.line else self.path
        sup = f" [suppressed: {self.suppressed_by}]" if self.suppressed_by else ""
        ex = f"\n      > {self.excerpt}" if self.excerpt else ""
        return f"  {self.severity.upper():7} {self.rule:34} {loc}{sup}\n      {self.message}{ex}"


def rel(root: Path, p: Path) -> str:
    try:
        return p.resolve().relative_to(root.resolve()).as_posix()
    except ValueError:
        return p.as_posix()


def iter_files(root: Path, include_dirs: Sequence[str] | None = None,
               exclude_prefixes: Sequence[str] = ()) -> Iterator[Path]:
    """Yield regular files under root, deterministic order, pruned."""
    starts = [root / d for d in include_dirs] if include_dirs else [root]
    seen: set[Path] = set()
    for start in starts:
        if start.is_file():
            if start not in seen:
                seen.add(start)
                yield start
            continue
        if not start.is_dir():
            continue
        for dirpath, dirnames, filenames in os.walk(start):
            dirnames[:] = sorted(d for d in dirnames if d not in PRUNE_DIRS)
            for fn in sorted(filenames):
                p = Path(dirpath) / fn
                r = rel(root, p)
                if any(r == e or r.startswith(e.rstrip("/") + "/") for e in exclude_prefixes):
                    continue
                if p in seen or p.is_symlink() or not p.is_file():
                    continue
                seen.add(p)
                yield p


def read_text(p: Path) -> str | None:
    """Return file text, or None for binary / oversized files."""
    if p.suffix.lower() in BINARY_EXT:
        return None
    try:
        if p.stat().st_size > MAX_TEXT_BYTES:
            return None
        raw = p.read_bytes()
    except OSError:
        return None
    if b"\x00" in raw[:4096]:
        return None
    return raw.decode("utf-8", errors="replace")


def sha256_file(p: Path) -> str:
    h = hashlib.sha256()
    with p.open("rb") as fh:
        for chunk in iter(lambda: fh.read(1 << 20), b""):
            h.update(chunk)
    return h.hexdigest()


def load_json(p: Path):
    return json.loads(p.read_text(encoding="utf-8"))


def clip(s: str, n: int = 180) -> str:
    s = " ".join(s.split())
    return s if len(s) <= n else s[: n - 1] + "…"


def line_of(text: str, pos: int) -> int:
    return text.count("\n", 0, pos) + 1


def sentence_window(text: str, start: int, end: int, radius: int = 220) -> tuple[str, str]:
    """Return (before, whole) for the sentence-ish window around a match.

    ``before`` is the text from the sentence start to the match start; used to
    decide whether a negation governs the match.  Sentences break on ``.!?``
    followed by whitespace, on blank lines and on list/heading line starts --
    but *not* on ``;`` so that "no A; no B; no C" policy lists stay together.
    """
    lo = max(0, start - radius)
    hi = min(len(text), end + radius)
    left = text[lo:start]
    brk = [m.end() for m in re.finditer(r"(?<![0-9])[.!?](?=\s)|\n\s*\n|\n\s*(?:[-*#>]|\d+\.)\s", left)]
    if brk:
        left = left[brk[-1]:]
    right = text[end:hi]
    m = re.search(r"(?<![0-9])[.!?](?=\s|$)|\n\s*\n|\n\s*(?:[-*#>]|\d+\.)\s", right)
    if m:
        right = right[: m.start()]
    return left, left + text[start:end] + right


def is_negated(before: str) -> bool:
    return bool(NEGATION_RE.search(before))


# Explicit "this phrase is banned" markers used by claim matrices and scripts' do-not-say tables.
POLICY_MARKER_RE = re.compile(
    r"forbidden|proibid\w*|rejected|n[ãa]o\s+dizer|do\s+not\s+say|don't\s+say|banned|vedad\w*|never\s+say|nunca\s+dizer",
    re.IGNORECASE,
)

CODE_EXT = {".ts", ".tsx", ".js", ".jsx", ".mjs", ".cjs", ".py", ".css", ".scss"}
_COMMENT_LINE_RE = re.compile(r"^\s*(?://|/\*|\*|#)")


def in_code_comment(path: Path, text: str, pos: int) -> bool:
    """True when ``pos`` sits on a comment line (or after ``//``) of a code file."""
    if path.suffix.lower() not in CODE_EXT:
        return False
    ls = text.rfind("\n", 0, pos) + 1
    head = text[ls:pos]
    return bool(_COMMENT_LINE_RE.match(text[ls:ls + 200])) or "//" in head.replace("://", "")


class Allowlist:
    """allowlist.json: {"entries": [{"rule","path","match","reason"}]}.

    ``rule`` and ``path`` accept a trailing ``*`` glob; ``match`` (optional) is
    a substring that must appear in the finding excerpt or message.  ``reason``
    is mandatory -- an entry without one is ignored.
    """

    def __init__(self, path: Path | None):
        self.entries: list[dict] = []
        self.path = path
        if path and path.is_file():
            data = load_json(path)
            for e in data.get("entries", []):
                if e.get("reason") and e.get("rule") and e.get("path"):
                    self.entries.append(e)

    @staticmethod
    def _glob(pat: str, val: str) -> bool:
        return val.startswith(pat[:-1]) if pat.endswith("*") else val == pat

    def match(self, f: Finding) -> str:
        for e in self.entries:
            if not self._glob(e["rule"], f.rule) or not self._glob(e["path"], f.path):
                continue
            m = e.get("match")
            if m and m not in f.excerpt and m not in f.message:
                continue
            return f"allowlist.json: {e['reason']}"
        return ""


def pragma_rules(lines: Sequence[str], lineno: int) -> set[str]:
    """Rules allowed by an inline pragma on this line or the one above."""
    out: set[str] = set()
    for i in (lineno - 1, lineno - 2):
        if 0 <= i < len(lines):
            out.update(PRAGMA_RE.findall(lines[i]))
    return out


def apply_suppressions(findings: Iterable[Finding], root: Path, allow: Allowlist) -> list[Finding]:
    cache: dict[str, list[str]] = {}
    out = []
    for f in findings:
        if f.severity != "info" and not f.suppressed_by:
            if f.line:
                if f.path not in cache:
                    t = read_text(root / f.path)
                    cache[f.path] = t.splitlines() if t else []
                allowed = pragma_rules(cache[f.path], f.line)
                if any(Allowlist._glob(a, f.rule) for a in allowed):
                    f.suppressed_by = "inline pragma"
            if not f.suppressed_by:
                f.suppressed_by = allow.match(f)
            if f.suppressed_by:
                f.severity = "info"
        out.append(f)
    return out


def base_parser(desc: str) -> argparse.ArgumentParser:
    ap = argparse.ArgumentParser(description=desc)
    ap.add_argument("--root", type=Path, default=DEFAULT_ROOT, help="repository root (default: two levels up)")
    ap.add_argument("--json", action="store_true", help="emit machine-readable JSON on stdout")
    ap.add_argument("--strict", action="store_true", help="warnings also fail the gate")
    ap.add_argument("--allowlist", type=Path, default=HERE / "allowlist.json")
    ap.add_argument("--show-info", action="store_true", help="print info-level findings in text mode")
    return ap


def summarize(findings: Sequence[Finding]) -> dict:
    return {s: sum(1 for f in findings if f.severity == s) for s in SEVERITIES}


def gate_failed(findings: Sequence[Finding], strict: bool) -> bool:
    c = summarize(findings)
    return c["error"] > 0 or (strict and c["warning"] > 0)


def finish(gate: str, findings: list[Finding], args, extra: dict | None = None) -> int:
    """Apply suppressions, print, return the exit code."""
    findings = apply_suppressions(findings, args.root, Allowlist(args.allowlist))
    findings.sort(key=lambda f: (SEVERITIES.index(f.severity), f.path, f.line, f.rule))
    failed = gate_failed(findings, args.strict)
    if args.json:
        json.dump({"gate": gate, "status": "fail" if failed else "pass", "counts": summarize(findings),
                   "extra": extra or {}, "findings": [f.to_dict() for f in findings]},
                  sys.stdout, ensure_ascii=False, indent=2)
        sys.stdout.write("\n")
    else:
        c = summarize(findings)
        print(f"[{gate}] {'FAIL' if failed else 'PASS'}  errors={c['error']} warnings={c['warning']} info={c['info']}")
        for f in findings:
            if f.severity == "info" and not args.show_info:
                continue
            print(f.render())
        for k, v in (extra or {}).items():
            print(f"  · {k}: {v}")
    return 1 if failed else 0
