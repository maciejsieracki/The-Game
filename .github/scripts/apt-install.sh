#!/usr/bin/env bash
# `apt-get update` + `apt-get install -y` for CI jobs, resistant to a slow mirror.
#
# Usage: bash "$GITHUB_WORKSPACE/.github/scripts/apt-install.sh" [apt options] package...
#
# GitHub runners prefer azure.archive.ubuntu.com. Usually the packages arrive in
# seconds, but now and then that mirror drops to 50-120 kB/s: job 158972462317
# spent 28 of its 30 minutes on the download and was cancelled before any test.
# apt changes the mirror only on an error, not on low speed, so this script does it:
#   1. update + download from the default mirror, at most APT_FAST_SECONDS each
#      (SIGTERM at that time; `timeout --kill-after=10` sends SIGKILL 10 s later
#      if apt ignores SIGTERM, so one step can last up to APT_FAST_SECONDS + 10 s);
#   2. if that fails, drop the Azure mirror and repeat without a total limit. apt's
#      own stall timeouts still apply, and timeout-minutes of the job is the bound,
#      so a slow but working mirror ends green, exactly as without this script;
#   3. install from the downloaded files; dpkg is never interrupted by a timeout.
# A failed download fails the job. Tests are not repeated.
set -euo pipefail

if [ "$#" -eq 0 ]; then
  echo "usage: apt-install.sh [apt options] package..." >&2
  exit 2
fi

fast_seconds="${APT_FAST_SECONDS:-120}"
mirror_file="${APT_MIRROR_FILE:-/etc/apt/apt-mirrors.txt}"
net=(-o Acquire::Retries=3 -o Acquire::http::Timeout=30 -o Acquire::https::Timeout=30)

if ! { sudo timeout --kill-after=10 "$fast_seconds" apt-get "${net[@]}" update &&
  sudo timeout --kill-after=10 "$fast_seconds" apt-get "${net[@]}" install -y --download-only "$@"; }; then
  echo "::warning::apt: the default mirror failed or needed more than ${fast_seconds} s, switching"
  # Only when another mirror remains; otherwise the second pass uses the same one.
  if [ -f "$mirror_file" ] && grep -q '://' < <(grep -v 'azure\.archive\.ubuntu\.com' "$mirror_file"); then
    sudo sed -i '/azure\.archive\.ubuntu\.com/d' "$mirror_file"
  fi
  sudo apt-get "${net[@]}" update
  sudo apt-get "${net[@]}" install -y --download-only "$@"
fi

sudo env DEBIAN_FRONTEND=noninteractive apt-get "${net[@]}" install -y "$@"
