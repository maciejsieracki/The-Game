#!/usr/bin/env bash
# System packages of Playwright's Chromium, installed through apt-install.sh.
#
# Usage: bash "$GITHUB_WORKSPACE/.github/scripts/playwright-deps.sh" path/to/playwright-core/cli.js
#
# `playwright install --with-deps` runs its own `apt-get update` and `apt-get install`
# on the default mirror, without the switch to the other one. This script asks
# Playwright which packages it needs (`install-deps --dry-run`) and installs
# them through apt-install.sh. Run `cli.js install chromium` (without --with-deps)
# afterwards. Two answer formats are known:
#   - newer releases (1.61.0, 1.63.0): the list of the missing packages, exit 1;
#   - 1.56.1: one line with the command it would run, naming every package of the
#     platform (apt-get skips the installed ones), exit 0.
# An answer in an unknown format fails the job: a changed Playwright must not
# silently skip the packages.
set -euo pipefail

cli="${1:?usage: playwright-deps.sh path/to/playwright-core/cli.js}"

# The dry run exits 1 when packages are missing, so the status alone is no error.
status=0
answer="$(node "$cli" install-deps --dry-run chromium)" || status=$?
echo "$answer"
if grep -qx 'All system dependencies are installed\.' <<< "$answer"; then
  exit 0
fi

# Format of 1.56.1. The whole answer must be this one command (`sudo -- ` only for a non-root user):
# anything before, after or inside it that is not a package name falls through to the error below.
package='[a-z0-9][a-z0-9+.:-]*'
command_line="^(sudo -- )?sh -c \"apt-get update&& apt-get install -y --no-install-recommends ($package( $package)*)\"\$"
if [ "$status" -eq 0 ] && [[ "$answer" =~ $command_line ]]; then
  read -r -a packages <<< "${BASH_REMATCH[2]}"
else
  declared="$(sed -n 's/^Missing system dependencies (\([0-9]*\)):$/\1/p' <<< "$answer")"
  mapfile -t packages < <(sed -n 's/^  \([a-z0-9][a-z0-9+.:-]*\)$/\1/p' <<< "$answer")
  if [ "${#packages[@]}" -eq 0 ] || [ "${#packages[@]}" != "$declared" ]; then
    echo "::error::playwright-deps: cannot read the package list from 'install-deps --dry-run'"
    exit 1
  fi
fi
bash "$(dirname "$0")/apt-install.sh" --no-install-recommends "${packages[@]}"
