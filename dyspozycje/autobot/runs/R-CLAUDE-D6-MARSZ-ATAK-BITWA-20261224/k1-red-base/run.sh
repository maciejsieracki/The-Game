#!/usr/bin/env bash
# Reproducible proof that K1 is red on base 59b222ed (round 3 defence, objection 3).
# Usage: bash run.sh <repo directory> <work directory outside the repo>
# The script does not touch the repo: it exports the base with git archive and appends
# the test target to the copied Cargo.toml only.
# Expected: cargo exits non-zero and the test fails on the assertion
# "K1: plan with force cleared on attack arrival" (k1_red_base.rs:81), not on compilation.
# The other half of K1 ("a pending field battle opens") cannot be measured on base: the base has no field battle API.
set -uo pipefail
REPO="${1:?give the repo directory}"
WORK="${2:?give a work directory outside the repo}"
BASE=59b222ed952bec5f4e0e6cab7670b2ba8716edf4
HERE="$(cd "$(dirname "$0")" && pwd)"
rm -rf "$WORK" && mkdir -p "$WORK"
git -C "$REPO" archive "$BASE" rust-port/engine rust-port/view-model | tar -x -C "$WORK" || exit 2
cd "$WORK/rust-port/engine" || exit 2
mkdir -p tests && cp "$HERE/k1_red_base.rs" tests/k1_red_base.rs
printf '\n[[test]]\nname = "k1_red_base"\npath = "tests/k1_red_base.rs"\n' >> Cargo.toml
export CARGO_TARGET_DIR="$WORK/.target" CARGO_INCREMENTAL=0 CARGO_BUILD_JOBS=2
cargo +1.100.1 test --test k1_red_base 2>&1 | tail -n 25
STATUS=${PIPESTATUS[0]}
echo "CARGO_EXIT=$STATUS (expected: non-zero, FAILED on the K1 assertion)"
rm -rf "$WORK"
exit 0
