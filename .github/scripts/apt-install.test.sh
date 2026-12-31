#!/usr/bin/env bash
# Tests of apt-install.sh and playwright-deps.sh with fake `sudo` and `apt-get` (no network, no root).
# Run: bash .github/scripts/apt-install.test.sh
set -uo pipefail
here="$(cd "$(dirname "$0")" && pwd)"
work="$(mktemp -d)"
trap 'rm -rf "$work"' EXIT
mkdir "$work/bin"
printf '#!/usr/bin/env bash\nexec "$@"\n' > "$work/bin/sudo"
# FAKE: ok | slow-update | slow-download | broken | no-packages. Azure counts as active while the mirror file lists it.
cat > "$work/bin/apt-get" <<'F'
#!/usr/bin/env bash
echo "$*" >> "$LOG"
azure=0; grep -q azure "$APT_MIRROR_FILE" 2>/dev/null && azure=1
case "$FAKE" in
  slow-update) case "$*" in *update) [ "$azure" = 1 ] && sleep 5 ;; esac ;;
  slow-download) case "$*" in *--download-only*) [ "$azure" = 1 ] && sleep 5 ;; esac ;;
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
  # 2 s, not 1: the 'fast' case must not time out on a loaded runner (stubs take milliseconds).
  PATH="$work/bin:$PATH" APT_FAST_SECONDS=2 bash "$here/apt-install.sh" --no-install-recommends pkg-a pkg-b > "$work/out" 2>&1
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

# Each step has its own time limit, so each is slowed down alone.
for step in slow-update slow-download; do
  run "$step" "$step" 0 "$two"
  check "$step: azure dropped" [ "$(grep -c azure "$APT_MIRROR_FILE")" -eq 0 ]
  check "$step: other mirror kept" grep -q '//archive.ubuntu.com' "$APT_MIRROR_FILE"
  check "$step: one install" [ "$(installs)" -eq 1 ]
  check "$step: warning in the log" grep -q '::warning::' "$work/out"
done

run 'only one mirror' no-packages 100 "$one"
check 'one mirror: file not emptied' grep -q azure "$APT_MIRROR_FILE"
check 'one mirror: no install after a failed download' [ "$(installs)" -eq 0 ]

run broken broken 100 "$two"
check 'broken: no install' [ "$(installs)" -eq 0 ]

if PATH="$work/bin:$PATH" bash "$here/apt-install.sh" > /dev/null 2>&1; then echo 'FAIL no arguments'; failures=1; fi

# playwright-deps.sh: `node` answers with $ANSWER and the status of the real dry run.
cat > "$work/bin/node" <<'F'
#!/usr/bin/env bash
printf '%b' "$ANSWER"
exit "$ANSWER_STATUS"
F
chmod +x "$work/bin/node"
deps() { # name, answer, its status, expected status, expected install lines
  export LOG="$work/log" APT_MIRROR_FILE="$work/mirrors" FAKE=ok ANSWER="$2" ANSWER_STATUS="$3"
  : > "$LOG"; printf '%b' "$two" > "$APT_MIRROR_FILE"
  PATH="$work/bin:$PATH" bash "$here/playwright-deps.sh" cli.js > "$work/out" 2>&1
  status=$?
  [ "$status" -eq "$4" ] || { echo "FAIL $1: status $status, expected $4"; cat "$work/out"; failures=1; }
  check "$1: installs" [ "$(installs)" -eq "$5" ]
}
deps 'deps: missing packages' 'Missing system dependencies (2):\n  pkg-a\n  pkg-b\n' 1 0 1
deps 'deps: nothing missing' 'All system dependencies are installed.\n' 0 0 0
deps 'deps: count differs from the list' 'Missing system dependencies (3):\n  pkg-a\n  pkg-b\n' 1 1 0
deps 'deps: unknown format' 'sudo apt-get install pkg-a pkg-b\n' 0 1 0
deps 'deps: Playwright failed' '' 1 1 0

# The answer of Playwright 1.56.1: one command line, exit 0 (`sh -c` when it runs as root).
cmd='sh -c "apt-get update&& apt-get install -y --no-install-recommends'
deps '1.56.1: command line (non-root)' "sudo -- $cmd pkg-a pkg-b\"\n" 0 0 1
deps '1.56.1: command line (root)' "$cmd pkg-a pkg-b\"\n" 0 0 1
# Real sample: `install-deps --dry-run chromium` of playwright-core 1.56.1 on ubuntu24.04-x64 (stdout, non-root).
real='libasound2t64 libatk-bridge2.0-0t64 libatk1.0-0t64 libatspi2.0-0t64 libcairo2 libcups2t64 libdbus-1-3 libdrm2 libgbm1 libglib2.0-0t64 libnspr4 libnss3 libpango-1.0-0 libx11-6 libxcb1 libxcomposite1 libxdamage1 libxext6 libxfixes3 libxkbcommon0 libxrandr2 xvfb fonts-noto-color-emoji fonts-unifont libfontconfig1 libfreetype6 xfonts-cyrillic xfonts-scalable fonts-liberation fonts-ipafont-gothic fonts-wqy-zenhei fonts-tlwg-loma-otf fonts-freefont-ttf'
export LOG="$work/log" APT_MIRROR_FILE="$work/mirrors" FAKE=ok ANSWER="sudo -- $cmd $real\"\n" ANSWER_STATUS=0
: > "$LOG"; printf '%b' "$two" > "$APT_MIRROR_FILE"
PATH="$work/bin:$PATH" bash "$here/playwright-deps.sh" cli.js > "$work/out" 2>&1
check '1.56.1: real sample accepted' [ "$?" -eq 0 ]
check '1.56.1: real sample, exactly these packages' [ "$(grep -v -- --download-only "$LOG" | grep -c -- "install -y --no-install-recommends $real\$")" -eq 1 ]
# Still red: the same command with anything that is not a package list, or around it.
deps '1.56.1: exit status 1' "sudo -- $cmd pkg-a pkg-b\"\n" 1 1 0
deps '1.56.1: no packages' "sudo -- $cmd\"\n" 0 1 0
deps '1.56.1: further command' "sudo -- $cmd pkg-a&& true pkg-b\"\n" 0 1 0
deps '1.56.1: option among packages' "sudo -- $cmd pkg-a --force-yes\"\n" 0 1 0
deps '1.56.1: extra line before' "something\nsudo -- $cmd pkg-a pkg-b\"\n" 0 1 0
deps '1.56.1: extra line after' "sudo -- $cmd pkg-a pkg-b\"\nsomething\n" 0 1 0
deps '1.56.1: other command' 'sudo -- sh -c "apt-get update&& apt-get upgrade -y pkg-a pkg-b"\n' 0 1 0

# Workflows install system packages only through these scripts: no `--with-deps` (Playwright runs its own apt-get on the
# default mirror, without the fallback and without a time limit) and no direct `apt-get install` in a workflow line.
# Comment lines are skipped; the matches are printed with their line numbers.
for wf in "$here"/../workflows/*.yml; do
  hits="$(grep -n -e '--with-deps' -e 'apt-get[^#]*install' "$wf" | grep -v ':[[:space:]]*#' || true)"
  if [ -n "$hits" ]; then
    echo "FAIL $(basename "$wf"): direct package install, use apt-install.sh or playwright-deps.sh"
    echo "$hits"
    failures=1
  fi
done

[ "$failures" -eq 0 ] && echo 'apt-install: all tests pass'
exit "$failures"
