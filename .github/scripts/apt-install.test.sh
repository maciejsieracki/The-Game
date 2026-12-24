#!/usr/bin/env bash
# Tests of apt-install.sh with fake `sudo` and `apt-get` (no network, no root).
# Run: bash .github/scripts/apt-install.test.sh
set -uo pipefail
here="$(cd "$(dirname "$0")" && pwd)"
work="$(mktemp -d)"
trap 'rm -rf "$work"' EXIT
mkdir "$work/bin"
printf '#!/usr/bin/env bash\nexec "$@"\n' > "$work/bin/sudo"
# FAKE: ok | slow-azure | broken | no-packages. Azure counts as active while the mirror file lists it.
cat > "$work/bin/apt-get" <<'F'
#!/usr/bin/env bash
echo "$*" >> "$LOG"
azure=0; grep -q azure "$APT_MIRROR_FILE" 2>/dev/null && azure=1
case "$FAKE" in
  slow-azure) [ "$azure" = 1 ] && sleep 5 ;;
  broken) exit 100 ;;
  no-packages) case "$*" in *install*) exit 100 ;; esac ;;
esac
exit 0
F
chmod +x "$work/bin/"*
failures=0
run() { # name, FAKE, expected status, mirror file content
  export LOG="$work/log" APT_MIRROR_FILE="$work/mirrors" FAKE="$2"
  : > "$LOG"; printf '%b' "$4" > "$APT_MIRROR_FILE"
  PATH="$work/bin:$PATH" APT_FAST_SECONDS=1 bash "$here/apt-install.sh" --no-install-recommends pkg-a pkg-b > "$work/out" 2>&1
  status=$?
  [ "$status" -eq "$3" ] || { echo "FAIL $1: status $status, expected $3"; cat "$work/out"; failures=1; }
}
check() { # name, condition...
  local name="$1"; shift
  "$@" || { echo "FAIL $name"; cat "$LOG" "$APT_MIRROR_FILE"; failures=1; }
}
two='http://azure.archive.ubuntu.com/ubuntu/\tpriority:1\nhttps://archive.ubuntu.com/ubuntu/\tpriority:2\n'
one='http://azure.archive.ubuntu.com/ubuntu/\tpriority:1\n'
installs() { grep -v -- --download-only "$LOG" | grep -c 'install -y --no-install-recommends pkg-a pkg-b'; }

run fast ok 0 "$two"
check 'fast: mirror kept' grep -q azure "$APT_MIRROR_FILE"
check 'fast: update, download, install' [ "$(wc -l < "$LOG")" -eq 3 ]
check 'fast: one install with all arguments' [ "$(installs)" -eq 1 ]

run slow slow-azure 0 "$two"
check 'slow: azure dropped' [ "$(grep -c azure "$APT_MIRROR_FILE")" -eq 0 ]
check 'slow: other mirror kept' grep -q '//archive.ubuntu.com' "$APT_MIRROR_FILE"
check 'slow: one install' [ "$(installs)" -eq 1 ]
check 'slow: warning in the log' grep -q '::warning::' "$work/out"

run 'only one mirror' no-packages 100 "$one"
check 'one mirror: file not emptied' grep -q azure "$APT_MIRROR_FILE"
check 'one mirror: no install after a failed download' [ "$(installs)" -eq 0 ]

run broken broken 100 "$two"
check 'broken: no install' [ "$(installs)" -eq 0 ]

if PATH="$work/bin:$PATH" bash "$here/apt-install.sh" > /dev/null 2>&1; then echo 'FAIL no arguments'; failures=1; fi

[ "$failures" -eq 0 ] && echo 'apt-install: all tests pass'
exit "$failures"
