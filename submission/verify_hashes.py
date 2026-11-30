#!/usr/bin/env python3
"""Recompute the sha256 of each generated artifact three ways and compare.

  1. the file in public/data/ of this checkout
  2. the value recorded in public/data/artifact-manifest.json, under both
     "artifacts" and, when present, "supplementary_artifacts"
  3. the bytes served by the public production alias (skipped with --offline)

A production MISMATCH means the checkout and the deployment differ. That is the
expected state between regenerating artifacts and redeploying; it is a failure
only if the checkout is supposed to be what is deployed.

Standard library only. Read-only: it writes nothing and calls no tax code.
Exit status 0 when every comparison made agrees, 1 otherwise.

Usage, from the repository root:
    python3 submission/verify_hashes.py
    python3 submission/verify_hashes.py --offline
    python3 submission/verify_hashes.py --base-url https://somi-fiscal.vercel.app
"""
from __future__ import annotations

import argparse
import hashlib
import json
import sys
import urllib.request
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
DATA = ROOT / "public" / "data"
MANIFEST = DATA / "artifact-manifest.json"
DEFAULT_BASE_URL = "https://somi-fiscal.vercel.app"


def sha256(data: bytes) -> str:
    return hashlib.sha256(data).hexdigest()


def fetch(url: str) -> bytes:
    request = urllib.request.Request(url, headers={"User-Agent": "somi-fiscal-verify-hashes"})
    with urllib.request.urlopen(request, timeout=20) as response:
        return response.read()


def main() -> int:
    parser = argparse.ArgumentParser(description=__doc__.splitlines()[0])
    parser.add_argument("--base-url", default=DEFAULT_BASE_URL)
    parser.add_argument("--offline", action="store_true", help="skip the production comparison")
    args = parser.parse_args()

    manifest_bytes = MANIFEST.read_bytes()
    manifest = json.loads(manifest_bytes)
    names = sorted(manifest["artifacts"])
    failed = False

    print(f"manifest generated_at_utc: {manifest.get('generated_at_utc')}")
    print(f"engine commit in manifest: {manifest['vendored_engine']['engine']['commit']}")
    print("| file | local sha256 | manifest | production |")
    print("|---|---|---|---|")

    rows = [("artifact-manifest.json", sha256(manifest_bytes), None)]
    rows += [(name, sha256((DATA / name).read_bytes()), manifest["artifacts"][name]["sha256"]) for name in names]
    supplementary = manifest.get("supplementary_artifacts", {})
    rows += [(name, sha256((DATA / name).read_bytes()), supplementary[name]["sha256"]) for name in sorted(supplementary)]

    for name, local, recorded in rows:
        manifest_cell = "n/a" if recorded is None else ("match" if recorded == local else "MISMATCH")
        if args.offline:
            production_cell = "skipped"
        else:
            try:
                served = sha256(fetch(f"{args.base_url.rstrip('/')}/data/{name}"))
                production_cell = "match" if served == local else f"MISMATCH {served}"
            except Exception as error:  # network failure is reported, never hidden
                production_cell = f"UNAVAILABLE ({type(error).__name__})"
        if "MISMATCH" in manifest_cell or "MISMATCH" in production_cell or "UNAVAILABLE" in production_cell:
            failed = True
        print(f"| `{name}` | `{local}` | {manifest_cell} | {production_cell} |")

    print("result:", "FAIL" if failed else "PASS")
    return 1 if failed else 0


if __name__ == "__main__":
    sys.exit(main())
