#!/usr/bin/env python3
"""Consistency check of the K3 vectors of R-CLAUDE-D6-MARSZ-ATAK-BITWA-20261224.

Run from rust-port/engine: python3 tests/p6_marsz_bitwa_vectors_check.py

The vectors in tests/p6_marsz_bitwa_vectors/k3.json are produced by tests/p6_marsz_bitwa_gen.mjs from the
pinned web code. This check verifies that the vectors name the expected pin and that the SHA-256 of the
generator is the one recorded in the vectors (a changed generator means the vectors are stale).
It is separate from tests/suites/generate.py, which only builds the test groups.
Exit code 0 = consistent, 1 = stale or incomplete.
"""

import hashlib
import json
import sys
from pathlib import Path

ENGINE = Path(__file__).resolve().parents[1]
VECTOR_PIN = "07d2fbd72f758705f8e1d59cc4968027ffbafe75"
VECTOR_JSON = ENGINE / "tests" / "p6_marsz_bitwa_vectors" / "k3.json"
VECTOR_GEN = ENGINE / "tests" / "p6_marsz_bitwa_gen.mjs"


def vector_problems():
    """List of problems with the K3 vectors (empty list = consistent)."""
    if not VECTOR_JSON.exists() or not VECTOR_GEN.exists():
        return [f"missing {VECTOR_JSON.relative_to(ENGINE)} or {VECTOR_GEN.relative_to(ENGINE)}"]
    doc = json.loads(VECTOR_JSON.read_text(encoding="utf-8"))
    problems = []
    if doc.get("pin") != VECTOR_PIN:
        problems.append(f"wrong pin {doc.get('pin')!r}")
    digest = hashlib.sha256(VECTOR_GEN.read_bytes()).hexdigest()
    if doc.get("generatorSha256") != digest:
        problems.append("generator changed after the vectors were generated")
    if not doc.get("resolve") or not doc.get("geometry"):
        problems.append("empty resolve or geometry section")
    return problems


def main():
    problems = vector_problems()
    for problem in problems:
        print("VECTORS STALE: " + problem)
    if problems:
        print("  (regenerate: node tests/p6_marsz_bitwa_gen.mjs <pinned gra/src> <esbuild> > "
              "tests/p6_marsz_bitwa_vectors/k3.json)")
        return 1
    print("OK: K3 vectors match the pin and the generator")
    return 0


if __name__ == "__main__":
    sys.exit(main())
