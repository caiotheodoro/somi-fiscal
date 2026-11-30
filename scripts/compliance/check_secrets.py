#!/usr/bin/env python3
"""Gate: no credentials in the tree.

Scans every text file (including generated JSON and this directory) for
provider-shaped tokens, private-key blocks, credentialed URLs, keyword
assignments with high-entropy values, and stray ``.env`` files.  The matched
value is never printed: excerpts are redacted to a 4-character prefix + length.
"""
from __future__ import annotations

import math
import re
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))
from common import Finding, base_parser, finish, iter_files, line_of, read_text, rel  # noqa: E402

GATE = "secrets"

# Lockfiles carry integrity hashes that look like entropy; they hold no secrets.
SKIP_FILES = {"package-lock.json", "pnpm-lock.yaml", "yarn.lock", "uv.lock"}

PROVIDER_PATTERNS: list[tuple[str, str]] = [
    ("secret.aws-access-key", r"\b(?:AKIA|ASIA)[0-9A-Z]{16}\b"),
    ("secret.github-token", r"\b(?:ghp|gho|ghu|ghs|ghr)_[A-Za-z0-9]{36,}\b"),
    ("secret.github-pat", r"\bgithub_pat_[A-Za-z0-9_]{60,}\b"),
    ("secret.anthropic-key", r"\bsk-ant-[A-Za-z0-9_\-]{24,}\b"),
    ("secret.openai-key", r"\bsk-(?:proj-|svcacct-)?[A-Za-z0-9_\-]{32,}\b"),
    ("secret.openrouter-key", r"\bsk-or-(?:v1-)?[A-Za-z0-9]{32,}\b"),
    ("secret.google-api-key", r"\bAIza[0-9A-Za-z_\-]{35}\b"),
    ("secret.slack-token", r"\bxox[abprs]-[A-Za-z0-9\-]{10,}\b"),
    ("secret.stripe-key", r"\b[sr]k_live_[A-Za-z0-9]{20,}\b"),
    ("secret.huggingface-token", r"\bhf_[A-Za-z0-9]{30,}\b"),
    ("secret.vercel-token", r"\bvercel_[A-Za-z0-9]{24,}\b"),
    ("secret.npm-token", r"\bnpm_[A-Za-z0-9]{36}\b"),
    ("secret.jwt", r"\beyJ[A-Za-z0-9_\-]{10,}\.eyJ[A-Za-z0-9_\-]{10,}\.[A-Za-z0-9_\-]{10,}\b"),
    ("secret.private-key-block", r"-----BEGIN (?:RSA |EC |DSA |OPENSSH |PGP |ENCRYPTED )?PRIVATE KEY(?: BLOCK)?-----"),
    ("secret.url-credentials", r"\b[a-z][a-z0-9+.\-]*://[^\s/:@'\"]{1,64}:[^\s/@'\"]{6,}@[A-Za-z0-9.\-]+"),
]
PROVIDER_RE = [(rule, re.compile(pat)) for rule, pat in PROVIDER_PATTERNS]

# keyword = "value" / keyword: "value" / KEYWORD=value (dotenv)
ASSIGN_RE = re.compile(
    r"""(?ix)
    \b([A-Za-z0-9_.\-]*(?:api[_\-]?key|secret|token|passwd|password|private[_\-]?key|auth|credential|bearer)[A-Za-z0-9_\-]*)
    ["']?\s*[:=]\s*
    (?:["'`]([^"'`\n]{12,})["'`]|([A-Za-z0-9_\-/+=.]{20,})(?=\s|$))
    """
)
BEARER_RE = re.compile(r"(?i)\bBearer\s+([A-Za-z0-9_\-.=+/]{24,})")

PLACEHOLDER_RE = re.compile(
    r"(?i)^(?:\$\{?[A-Z0-9_:.]+\}?|<[^>]+>|x{6,}|\*{6,}|your[_\-]|changeme|example|placeholder|redacted|"
    r"todo|none|null|undefined|process\.env|import\.meta|os\.environ|secret:)"
)
ENV_OK = {".env.example", ".env.sample", ".env.template"}


def entropy(s: str) -> float:
    if not s:
        return 0.0
    n = len(s)
    return -sum((s.count(c) / n) * math.log2(s.count(c) / n) for c in set(s))


def redact(s: str) -> str:
    return f"{s[:4]}…<redacted len={len(s)}>"


def looks_secret(val: str) -> bool:
    v = val.strip()
    if PLACEHOLDER_RE.search(v) or " " in v:
        return False
    if re.fullmatch(r"[0-9a-f]{40}|[0-9a-f]{64}", v):  # git sha / sha256 digests are provenance, not secrets
        return False
    if re.fullmatch(r"[A-Za-z_][A-Za-z0-9_.]*(\(.*\))?", v) and entropy(v) < 4.0:  # identifier / call
        return False
    classes = sum(bool(re.search(p, v)) for p in (r"[a-z]", r"[A-Z]", r"[0-9]"))
    return len(v) >= 20 and classes >= 2 and entropy(v) >= 3.5


def run(root: Path, opts=None):
    findings: list[Finding] = []
    n_files = 0
    for p in iter_files(root):
        r = rel(root, p)
        name = p.name
        if name.startswith(".env") and name not in ENV_OK:
            findings.append(Finding(GATE, "secret.dotenv-file", "error", r, 0,
                                    "dotenv file present in tree; only .env.example may ship"))
        if name in SKIP_FILES:
            continue
        text = read_text(p)
        if text is None:
            continue
        n_files += 1
        seen: set[tuple[int, int]] = set()
        for rule, rx in PROVIDER_RE:
            for m in rx.finditer(text):
                if rule == "secret.url-credentials" and PLACEHOLDER_RE.search(m.group(0).split(":")[-1].split("@")[0]):
                    continue
                seen.add((m.start(), m.end()))
                findings.append(Finding(GATE, rule, "error", r, line_of(text, m.start()),
                                        "provider-shaped credential", redact(m.group(0))))
        for m in ASSIGN_RE.finditer(text):
            val = m.group(2) or m.group(3) or ""
            if any(s <= m.start(2 if m.group(2) else 3) < e for s, e in seen):
                continue
            if looks_secret(val):
                findings.append(Finding(GATE, "secret.keyword-assignment", "error", r, line_of(text, m.start()),
                                        f"high-entropy value assigned to `{m.group(1)}`", redact(val)))
        for m in BEARER_RE.finditer(text):
            if looks_secret(m.group(1)) and not any(s <= m.start(1) < e for s, e in seen):
                findings.append(Finding(GATE, "secret.bearer-token", "error", r, line_of(text, m.start()),
                                        "literal bearer token", redact(m.group(1))))
    gi = root / ".gitignore"
    gi_text = gi.read_text(encoding="utf-8") if gi.is_file() else ""
    if not re.search(r"(?m)^\.env", gi_text):
        findings.append(Finding(GATE, "secret.gitignore-env", "warning", ".gitignore", 0,
                                ".gitignore does not ignore .env* files"))
    return findings, {"files_scanned": n_files}


def main(argv=None) -> int:
    args = base_parser(__doc__).parse_args(argv)
    findings, extra = run(args.root)
    return finish(GATE, findings, args, extra)


if __name__ == "__main__":
    raise SystemExit(main())
