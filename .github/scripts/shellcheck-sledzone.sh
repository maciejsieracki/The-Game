#!/usr/bin/env bash
# Shellcheck of every git-tracked *.sh under .github/ and tools/.
#
# Usage (from the repo root): bash .github/scripts/shellcheck-sledzone.sh
#
# The file list comes from `git ls-files`, not from a hand-kept list, so a new
# tracked script is checked automatically. Used by actionlint.yml and by the
# local gate "shellcheck-sledzone" in tools/bramki-przed-push.map.json.
set -euo pipefail

# Only git-tracked files are listed. A script that is not yet tracked (no
# `git add`) is skipped silently; CI checks out a tracked PR, so this is fine there.
mapfile -t skrypty < <(git ls-files -- '.github/*.sh' 'tools/*.sh')
if [ "${#skrypty[@]}" -eq 0 ]; then
  echo "shellcheck-sledzone: no tracked .sh under .github/ or tools/" >&2
  exit 1
fi
echo "shellcheck-sledzone: ${#skrypty[@]} file(s)"
shellcheck "${skrypty[@]}"
