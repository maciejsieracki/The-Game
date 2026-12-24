#!/usr/bin/env bash
# System packages of Playwright's Chromium, installed through apt-install.sh.
#
# Usage: bash "$GITHUB_WORKSPACE/.github/scripts/playwright-deps.sh" path/to/playwright-core/cli.js
#
# `playwright install --with-deps` runs its own `apt-get update` and `apt-get install`
# on the default mirror, without the switch to the other one. This script asks
# Playwright which packages are missing (`install-deps --dry-run`) and installs
# exactly those. Run `cli.js install chromium` (without --with-deps) afterwards.
# An answer in an unknown format fails the job: a changed Playwright must not
# silently skip the packages.
set -euo pipefail

cli="${1:?usage: playwright-deps.sh path/to/playwright-core/cli.js}"

# The dry run exits 1 when packages are missing, so the status alone is no error.
answer="$(node "$cli" install-deps --dry-run chromium)" || true
echo "$answer"
if grep -qx 'All system dependencies are installed\.' <<< "$answer"; then
  exit 0
fi

declared="$(sed -n 's/^Missing system dependencies (\([0-9]*\)):$/\1/p' <<< "$answer")"
mapfile -t packages < <(sed -n 's/^  \([a-z0-9][a-z0-9+.:-]*\)$/\1/p' <<< "$answer")
if [ "${#packages[@]}" -eq 0 ] || [ "${#packages[@]}" != "$declared" ]; then
  echo "::error::playwright-deps: cannot read the package list from 'install-deps --dry-run'"
  exit 1
fi
bash "$(dirname "$0")/apt-install.sh" --no-install-recommends "${packages[@]}"
