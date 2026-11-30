#!/usr/bin/env python3
"""Generate the evidence section of PROVENANCE.md from bytes on disk.

Nothing here is typed: every hash is recomputed, every count is read from
``public/data/evidence.json``.  Output goes to stdout unless ``--out`` is given
(this lane does not own PROVENANCE.md; the integrator pastes or pipes it).
The output is deterministic for a given tree (no timestamps).
"""
from __future__ import annotations

import argparse
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))
from common import DEFAULT_ROOT, load_json, sha256_file  # noqa: E402
from check_provenance import detect_license  # noqa: E402


def build(root: Path) -> str:
    data = root / "public" / "data"
    man = load_json(data / "artifact-manifest.json")
    ev = load_json(data / "evidence.json")
    vend = load_json(root / "engine" / "VENDORED_PROVENANCE.json")
    eng = vend["engine"]
    rfb = ev.get("rfb_receipt", {})
    card = ev.get("baseline_measurement_card", {})
    lic = detect_license((root / "LICENSE").read_text(encoding="utf-8", errors="replace")) if (root / "LICENSE").is_file() else "MISSING"
    L: list[str] = []
    L.append("<!-- BEGIN GENERATED: scripts/compliance/gen_provenance.py — do not edit by hand -->")
    L.append("## Generated evidence inventory")
    L.append("")
    L.append(f"Submission licence: {lic} (`LICENSE`).")
    L.append("")
    L.append("### Engine (single source of truth)")
    L.append("")
    L.append(f"- Repository: `{eng['repo']}`")
    L.append(f"- Commit: `{eng['commit']}`")
    L.append(f"- Entry point: `{eng['source_path']}`")
    L.append("- Inventory file: `engine/VENDORED_PROVENANCE.json`")
    L.append("")
    L.append("| Upstream source | Vendored copy | sha256 (recomputed) | matches record |")
    L.append("|---|---|---|---|")
    for c in vend["copied_files"]:
        fp = root / c["dest"]
        actual = sha256_file(fp) if fp.is_file() else "MISSING"
        L.append(f"| `{c['source']}` | `{c['dest']}` | `{actual}` | {'yes' if actual == c['sha256'] else 'NO'} |")
    L.append("")
    L.append("### Generated artifacts (`public/data/artifact-manifest.json`)")
    L.append("")
    L.append("| Artifact | sha256 (recomputed) | matches manifest |")
    L.append("|---|---|---|")
    for name in sorted(man["artifacts"]):
        fp = data / name
        actual = sha256_file(fp) if fp.is_file() else "MISSING"
        L.append(f"| `public/data/{name}` | `{actual}` | {'yes' if actual == man['artifacts'][name]['sha256'] else 'NO'} |")
    for name in sorted(man.get("supplementary_artifacts", {})):
        fp = data / name
        actual = sha256_file(fp) if fp.is_file() else "MISSING"
        expected = man["supplementary_artifacts"][name]["sha256"]
        L.append(f"| `public/data/{name}` | `{actual}` | {'yes' if actual == expected else 'NO'} |")
    L.append("")
    if rfb:
        L.append("### Receita Federal differential receipt")
        L.append("")
        L.append(f"- Calculator: `{rfb.get('rfb_repo')}` (MIT licence, per upstream `contabench/DATA_SOURCES.md`; not vendored here), "
                 f"commit `{rfb.get('rfb_commit_sha')}`, database `{rfb.get('rfb_db_version', {}).get('version')}`")
        L.append(f"- Receipt: `{rfb.get('source_path')}` sha256 `{rfb.get('sha256')}`")
        L.append(f"- Mode `{rfb.get('mode')}`, seed {rfb.get('seed')}: {rfb.get('n_compared')} of {rfb.get('n_vectors')} vectors compared, "
                 f"{rfb.get('n_discrepancies')} discrepancies at tolerance R$ {rfb.get('tolerance_brl')}")
        L.append(f"- Fields compared: {', '.join('`%s`' % f for f in rfb.get('fields_compared', []))}")
        L.append(f"- Not covered by the receipt: {'; '.join(rfb.get('not_covered', []))}")
        nc = rfb.get("negative_control")
        if nc:
            L.append(f"- Negative control ({nc.get('mutation')}): {nc.get('discrepancies')} discrepancies on {nc.get('n_compared')} compared vectors")
        L.append("")
    if card:
        L.append("### Baseline measurement card")
        L.append("")
        L.append(f"- `{card.get('source_path')}` sha256 `{card.get('sha256')}` — split `{card.get('split')}`, seed {card.get('seed')}, "
                 f"{card.get('n_items')} items")
        L.append("")
    L.append("Verify: `python3 scripts/compliance/run_all.py` (recomputes every hash above; with a contabench checkout it also "
             "checks the vendored files and receipts against the pinned commit).")
    L.append("<!-- END GENERATED -->")
    return "\n".join(L) + "\n"


def main(argv=None) -> int:
    ap = argparse.ArgumentParser(description=__doc__)
    ap.add_argument("--root", type=Path, default=DEFAULT_ROOT)
    ap.add_argument("--out", type=Path, default=None)
    args = ap.parse_args(argv)
    text = build(args.root)
    if args.out:
        args.out.write_text(text, encoding="utf-8")
    else:
        sys.stdout.write(text)
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
