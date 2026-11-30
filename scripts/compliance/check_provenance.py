#!/usr/bin/env python3
"""Gate: licence and provenance references are present and the hashes are true.

Recomputes everything from bytes on disk; no number or hash is typed here.

* licence: LICENSE exists and is recognisable; package.json ``license`` agrees;
  direct npm dependencies (when node_modules is present) carry permissive
  licences; upstream engine repo has a licence file (when reachable).
* artifacts: every ``public/data/*.json`` is listed in artifact-manifest.json
  and its sha256 matches; no listed artifact is missing.
* vendored engine: every file under ``engine/contabench_vendored`` is either
  listed (with matching sha256) in both artifact-manifest.json and
  engine/VENDORED_PROVENANCE.json or is an empty/docstring-only ``__init__.py``;
  with ``--upstream`` the listed sha256 must equal
  ``git show <commit>:<source>`` in contabench, i.e. the copy is unmodified.
* engine identity: one engine repo + commit across presets.json, evidence.json,
  the manifest, VENDORED_PROVENANCE.json and contracts/release-contract.json.
* upstream receipts: evidence.json ``sha256``/``source_path`` pairs and
  eval-scorecard ``artifact`` paths are checked against the upstream commit.
* documents: PROVENANCE.md names the engine repo, the commit, the RFB
  calculator repo + its licence, and each artifact; "living document"
  placeholders are warnings, errors with ``--release``.
"""
from __future__ import annotations

import json
import os
import re
import subprocess
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))
from common import HERE, Finding, base_parser, finish, iter_files, load_json, rel, sha256_file  # noqa: E402
import hashlib  # noqa: E402

GATE = "provenance"
LICENSE_SIGNATURES = [
    ("Apache-2.0", r"Apache License\s+Version 2\.0"),
    ("MIT", r"\bMIT License\b|Permission is hereby granted, free of charge"),
    ("BSD", r"Redistribution and use in source and binary forms"),
    ("ISC", r"\bISC License\b"),
    ("MPL-2.0", r"Mozilla Public License,? [Vv]ersion 2\.0"),
]
PLACEHOLDER_RE = re.compile(
    r"(?i)living document|must be updated|before freeze|final freeze required|\bTBD\b|\bTODO\b|to be filled|placeholder|<sha>|<hash>")


def F(rule, sev, path, msg, line=0, excerpt=""):
    return Finding(GATE, rule, sev, path, line, msg, excerpt)


def git_show_sha(upstream: Path, commit: str, path: str) -> str | None:
    try:
        out = subprocess.run(["git", "-C", str(upstream), "show", f"{commit}:{path}"],
                             capture_output=True, timeout=30, check=False)
    except (OSError, subprocess.SubprocessError):
        return None
    return hashlib.sha256(out.stdout).hexdigest() if out.returncode == 0 else None


def git_path_exists(upstream: Path, commit: str, path: str) -> bool | None:
    try:
        out = subprocess.run(["git", "-C", str(upstream), "cat-file", "-e", f"{commit}:{path}"],
                             capture_output=True, timeout=30, check=False)
    except (OSError, subprocess.SubprocessError):
        return None
    return out.returncode == 0


def detect_license(text: str) -> str:
    for name, pat in LICENSE_SIGNATURES:
        if re.search(pat, text):
            return name
    return ""


def trivial_init(p: Path) -> bool:
    if p.name != "__init__.py":
        return False
    src = p.read_text(encoding="utf-8", errors="replace")
    src = re.sub(r'(?s)^\s*(""".*?"""|\'\'\'.*?\'\'\')', "", src)
    return all(not ln.strip() or ln.strip().startswith("#") for ln in src.splitlines())


def run(root: Path, opts=None):
    opts = opts or {}
    release = bool(opts.get("release"))
    soft = "error" if release else "warning"
    upstream = opts.get("upstream")
    cfg = load_json(HERE / "config.json")
    out: list[Finding] = []
    stats: dict = {"artifacts_hashed": 0, "vendored_files_hashed": 0, "upstream_checked": 0, "upstream": "not available"}

    # ---- licence
    lic_name = ""
    lic = root / "LICENSE"
    if not lic.is_file():
        out.append(F("license.missing", "error", "LICENSE", "no LICENSE file at repository root"))
    else:
        lic_name = detect_license(lic.read_text(encoding="utf-8", errors="replace"))
        stats["license"] = lic_name or "unrecognised"
        if not lic_name:
            out.append(F("license.unrecognised", "warning", "LICENSE", "LICENSE text matches no known licence signature"))
    pkg_p = root / "package.json"
    pkg = load_json(pkg_p) if pkg_p.is_file() else {}
    if pkg:
        pl = pkg.get("license")
        if not pl:
            out.append(F("license.package-json-field", "warning", "package.json",
                         f"package.json has no `license` field (LICENSE is {lic_name or 'unrecognised'})"))
        elif lic_name and pl != lic_name and not (lic_name == "BSD" and pl.startswith("BSD")):
            out.append(F("license.package-json-mismatch", "error", "package.json",
                         f"package.json license `{pl}` disagrees with LICENSE ({lic_name})"))
    readme = (root / "README.md").read_text(encoding="utf-8", errors="replace") if (root / "README.md").is_file() else ""
    if readme and not re.search(r"(?i)\blicen[sc]e\b|licen[çc]a", readme):
        out.append(F("license.readme-reference", "warning", "README.md", "README.md never mentions the licence"))
    if readme and "PROVENANCE.md" not in readme:
        out.append(F("provenance.readme-reference", "warning", "README.md", "README.md does not link PROVENANCE.md"))
    bad_lic = re.compile(cfg["non_permissive_license_re"])
    nm = root / "node_modules"
    if pkg and nm.is_dir():
        n = 0
        for dep in sorted({**pkg.get("dependencies", {}), **pkg.get("devDependencies", {})}):
            dp = nm / dep / "package.json"
            if not dp.is_file():
                continue
            try:
                dl = load_json(dp).get("license")
            except Exception:
                dl = None
            n += 1
            dl_s = dl if isinstance(dl, str) else json.dumps(dl)
            if not dl:
                out.append(F("license.dependency-unknown", "warning", f"node_modules/{dep}/package.json",
                             f"direct dependency `{dep}` declares no licence"))
            elif bad_lic.search(dl_s):
                out.append(F("license.dependency-non-permissive", "error", f"node_modules/{dep}/package.json",
                             f"direct dependency `{dep}` is `{dl_s}`"))
        stats["direct_deps_license_checked"] = n

    # ---- artifact manifest
    data_dir = root / "public" / "data"
    man_p = data_dir / "artifact-manifest.json"
    manifest = {}
    if not man_p.is_file():
        out.append(F("artifact.manifest-missing", "error", "public/data/artifact-manifest.json", "artifact manifest missing"))
    else:
        manifest = load_json(man_p)
    listed = manifest.get("artifacts", {})
    supplementary = manifest.get("supplementary_artifacts", {})
    listed_all = {**listed, **supplementary}
    on_disk = sorted(p.name for p in data_dir.glob("*.json") if p.name != man_p.name) if data_dir.is_dir() else []
    for name in on_disk:
        r = f"public/data/{name}"
        if name not in listed_all:
            out.append(F("artifact.unlisted", "error", r, "artifact is not listed in artifact-manifest.json (no hash, no provenance)"))
            continue
        actual = sha256_file(data_dir / name)
        stats["artifacts_hashed"] += 1
        if actual != listed_all[name].get("sha256"):
            out.append(F("artifact.hash-mismatch", "error", r,
                         f"sha256 {actual} != manifest {listed_all[name].get('sha256')} (edited by hand or manifest stale)"))
    for name in sorted(set(listed_all) - set(on_disk)):
        out.append(F("artifact.listed-but-missing", "error", f"public/data/{name}", "listed in manifest but absent on disk"))
    for p in iter_files(root, include_dirs=["public"]):
        r = rel(root, p)
        if p.suffix == ".json" and not r.startswith("public/data/"):
            out.append(F("artifact.outside-data-dir", "warning", r, "JSON under public/ outside public/data is not covered by the manifest"))

    # ---- vendored engine
    vend_p = root / "engine" / "VENDORED_PROVENANCE.json"
    vend = load_json(vend_p) if vend_p.is_file() else {}
    if not vend:
        out.append(F("vendored.provenance-missing", "error", "engine/VENDORED_PROVENANCE.json", "vendored provenance file missing"))
    man_v = manifest.get("vendored_engine", {})
    if vend and man_v and vend != man_v:
        out.append(F("vendored.manifest-disagrees", "error", "public/data/artifact-manifest.json",
                     "artifact-manifest.json vendored_engine block differs from engine/VENDORED_PROVENANCE.json"))
    copied = {c["dest"]: c for c in (vend or man_v).get("copied_files", [])}
    for dest, c in sorted(copied.items()):
        fp = root / dest
        if not fp.is_file():
            out.append(F("vendored.listed-but-missing", "error", dest, "vendored file listed but absent"))
            continue
        actual = sha256_file(fp)
        stats["vendored_files_hashed"] += 1
        if actual != c.get("sha256"):
            out.append(F("vendored.hash-mismatch", "error", dest,
                         f"sha256 {actual} != recorded {c.get('sha256')} (vendored engine edited locally)"))
    vend_dir = root / "engine"
    if vend_dir.is_dir():
        for p in iter_files(root, include_dirs=["engine"]):
            r = rel(root, p)
            if r in copied or r == "engine/VENDORED_PROVENANCE.json" or p.suffix in {".md", ".json", ".txt"}:
                continue
            if trivial_init(p):
                continue
            out.append(F("vendored.unlisted-file", "error", r,
                         "file under engine/ is not in copied_files: unprovenanced engine code (possible second tax engine)"))

    # ---- one engine identity
    idents: dict[str, tuple[str, str]] = {}
    for name in ("presets.json", "evidence.json"):
        fp = data_dir / name
        if fp.is_file():
            e = load_json(fp).get("engine", {})
            idents[f"public/data/{name}"] = (e.get("repo", ""), e.get("commit", ""))
    if man_v.get("engine"):
        idents["public/data/artifact-manifest.json"] = (man_v["engine"].get("repo", ""), man_v["engine"].get("commit", ""))
    if vend.get("engine"):
        idents["engine/VENDORED_PROVENANCE.json"] = (vend["engine"].get("repo", ""), vend["engine"].get("commit", ""))
    con_p = root / "contracts" / "release-contract.json"
    if con_p.is_file():
        e = load_json(con_p).get("engine_source", {})
        idents["contracts/release-contract.json"] = (e.get("repo", ""), e.get("commit", ""))
    full = sorted({c for _, c in idents.values() if len(c) == 40})
    repos = sorted({r_ for r_, _ in idents.values() if r_})
    commit = full[0] if len(full) == 1 else ""
    repo = repos[0] if len(repos) == 1 else ""
    stats["engine_repo"], stats["engine_commit"] = repo or repos, commit or full
    if len(repos) != 1:
        out.append(F("engine.repo-inconsistent", "error", "public/data", f"engine repo not unique across artifacts: {repos}"))
    if len(full) != 1:
        out.append(F("engine.commit-inconsistent", "error", "public/data", f"expected exactly one full engine commit, got {full}"))
    for path, (_, c) in sorted(idents.items()):
        if not c:
            out.append(F("engine.commit-missing", "error", path, "engine commit not recorded"))
        elif commit and not commit.startswith(c):
            out.append(F("engine.commit-inconsistent", "error", path, f"records commit {c}, others record {commit}"))
        elif len(c) < 40:
            out.append(F("engine.commit-abbreviated", "info", path, f"abbreviated commit {c} (prefix of {commit})"))
    pres_p = data_dir / "presets.json"
    if pres_p.is_file():
        gb = load_json(pres_p).get("generated_by", "")
        if not gb or not (root / gb).is_file():
            out.append(F("artifact.generator-missing", "error", "public/data/presets.json",
                         f"generated_by `{gb}` does not exist; presets cannot be regenerated"))

    # ---- upstream cross-check
    if upstream is None:
        env = os.environ.get("CONTABENCH_DIR")
        cand = Path(env) if env else root.parent / "contabench"
        upstream = cand if (cand / ".git").exists() else None
    if upstream and commit:
        upstream = Path(upstream)
        stats["upstream"] = str(upstream)
        if git_path_exists(upstream, commit, "pyproject.toml") is None or git_show_sha(upstream, commit, "pyproject.toml") is None:
            out.append(F("upstream.commit-unreachable", soft, "engine/VENDORED_PROVENANCE.json",
                         f"commit {commit} not readable in {upstream}"))
        else:
            for dest, c in sorted(copied.items()):
                up = git_show_sha(upstream, commit, c.get("source", ""))
                stats["upstream_checked"] += 1
                if up is None:
                    out.append(F("upstream.source-missing", "error", dest, f"source `{c.get('source')}` absent at {commit[:12]}"))
                elif up != c.get("sha256"):
                    out.append(F("upstream.vendored-diverges", "error", dest,
                                 f"recorded sha256 differs from upstream {c.get('source')}@{commit[:12]} ({up}); "
                                 "the vendored engine is not the contabench engine"))
            ev_p = data_dir / "evidence.json"
            if ev_p.is_file():
                ev = load_json(ev_p)
                for key, block in sorted(ev.items()):
                    if isinstance(block, dict) and "sha256" in block and "source_path" in block:
                        sp = block["source_path"].split("/", 1)[1] if block["source_path"].startswith("contabench/") else block["source_path"]
                        up = git_show_sha(upstream, commit, sp)
                        stats["upstream_checked"] += 1
                        if up is None:
                            out.append(F("upstream.receipt-missing", "error", "public/data/evidence.json",
                                         f"{key}: `{sp}` is not committed at {commit[:12]} (evidence must be a committed receipt)"))
                        elif up != block["sha256"]:
                            out.append(F("upstream.receipt-hash-mismatch", "error", "public/data/evidence.json",
                                         f"{key}: recorded sha256 != upstream {sp}@{commit[:12]} ({up})"))
            sc_p = data_dir / "eval-scorecard.json"
            if sc_p.is_file():
                missing = []
                rows = load_json(sc_p).get("rows", [])
                for i, row in enumerate(rows):
                    a = row.get("artifact", "")
                    sp = a.split("/", 1)[1] if a.startswith("contabench/") else a
                    stats["upstream_checked"] += 1
                    if not a or not git_path_exists(upstream, commit, sp):
                        missing.append(f"rows[{i}] {a or '<none>'}")
                if missing:
                    out.append(F("upstream.scorecard-artifact-uncommitted", soft, "public/data/eval-scorecard.json",
                                 f"{len(missing)}/{len(rows)} scorecard rows cite an artifact not committed at {commit[:12]}; "
                                 f"first: {missing[0]}"))
            if not any(git_path_exists(upstream, commit, n) for n in ("LICENSE", "LICENSE.md", "LICENSE.txt", "COPYING")):
                out.append(F("license.upstream-missing", "warning", "engine/VENDORED_PROVENANCE.json",
                             f"{repo or 'upstream engine'}@{commit[:12]} has no LICENSE file; the licence under which "
                             "engine/contabench_vendored is redistributed must be stated in PROVENANCE.md"))
    else:
        out.append(F("upstream.not-checked", "warning" if release else "info", "engine/VENDORED_PROVENANCE.json",
                     "upstream contabench checkout not available; vendored==upstream and receipt hashes not cross-checked"))

    # ---- documents
    prov_p = root / "PROVENANCE.md"
    if not prov_p.is_file():
        out.append(F("provenance.missing", "error", "PROVENANCE.md", "PROVENANCE.md missing"))
    else:
        prov = prov_p.read_text(encoding="utf-8", errors="replace")
        lines = prov.splitlines()
        if repo and repo not in prov:
            out.append(F("provenance.engine-repo", "error", "PROVENANCE.md", f"engine repo `{repo}` not named"))
        if commit and commit[:7] not in prov:
            out.append(F("provenance.engine-commit", soft, "PROVENANCE.md", f"engine commit {commit[:12]}… not recorded"))
        ev_p = data_dir / "evidence.json"
        rfb = load_json(ev_p).get("rfb_receipt", {}) if ev_p.is_file() else {}
        rfb_repo = rfb.get("rfb_repo", "")
        shipped_docs = prov + "\n" + readme
        for extra_doc in ("NOTICE", "NOTICE.md", "THIRD_PARTY_NOTICES.md"):
            if (root / extra_doc).is_file():
                shipped_docs += (root / extra_doc).read_text(encoding="utf-8", errors="replace")
        if rfb_repo:
            if rfb_repo not in shipped_docs:
                out.append(F("provenance.rfb-reference", soft, "PROVENANCE.md",
                             f"RFB calculator `{rfb_repo}` (evidence.json rfb_receipt) is not referenced in PROVENANCE.md/README.md/NOTICE"))
            elif not re.search(r"\bMIT\b", shipped_docs):
                out.append(F("provenance.rfb-license", soft, "PROVENANCE.md",
                             f"`{rfb_repo}` is referenced without stating its licence"))
            if rfb.get("rfb_commit_sha") and rfb["rfb_commit_sha"][:7] not in shipped_docs:
                out.append(F("provenance.rfb-commit", soft, "PROVENANCE.md",
                             f"pinned RFB commit {rfb['rfb_commit_sha'][:12]}… not recorded"))
        for name in sorted(listed):
            sha = listed[name].get("sha256", "")
            if name not in prov:
                out.append(F("provenance.artifact-unreferenced", soft, "PROVENANCE.md", f"artifact `{name}` not referenced"))
            elif sha and sha[:12] not in prov and "artifact-manifest.json" not in prov:
                out.append(F("provenance.artifact-hash", soft, "PROVENANCE.md",
                             f"`{name}` referenced without its sha256 or a pointer to artifact-manifest.json"))
        for dest in sorted(copied):
            if dest not in prov and "VENDORED_PROVENANCE.json" not in prov:
                out.append(F("provenance.vendored-inventory", soft, "PROVENANCE.md", f"copied file `{dest}` not inventoried"))
        for i, ln in enumerate(lines, 1):
            if PLACEHOLDER_RE.search(ln):
                out.append(F("provenance.placeholder", soft, "PROVENANCE.md", "unfinished-provenance wording", i, ln.strip()[:180]))
    return out, stats


def main(argv=None) -> int:
    ap = base_parser(__doc__)
    ap.add_argument("--upstream", type=Path, default=None, help="contabench checkout (default: $CONTABENCH_DIR or ../contabench)")
    ap.add_argument("--release", action="store_true", help="freeze mode: provenance gaps become errors")
    args = ap.parse_args(argv)
    findings, extra = run(args.root, {"upstream": args.upstream, "release": args.release})
    return finish(GATE, findings, args, extra)


if __name__ == "__main__":
    raise SystemExit(main())
