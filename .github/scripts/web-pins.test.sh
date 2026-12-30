#!/usr/bin/env bash
# Tests of web-pins.sh on a real shallow clone of a local origin (no network). A pin that the origin does not have is a
# failure, never a skip. Run: bash .github/scripts/web-pins.test.sh
set -uo pipefail
here="$(cd "$(dirname "$0")" && pwd)"
script="$here/web-pins.sh"
work="$(mktemp -d)"
trap 'rm -rf "$work"' EXIT
failures=0
expect() { # expect <description> <expected exit: 0|nonzero> <command...>
  local description="$1" want="$2"
  shift 2
  "$@" > "$work/out" 2>&1
  local status=$?
  if { [ "$want" = 0 ] && [ "$status" -eq 0 ]; } || { [ "$want" = nonzero ] && [ "$status" -ne 0 ]; }; then
    echo "ok   $description"
  else
    echo "FAIL $description (exit $status)"; cat "$work/out"
    failures=$((failures + 1))
  fi
}

# Local origin: the first commit is the old pin (it is not the tip and has the control file), the tip is a second commit.
git init -q "$work/origin"
mkdir -p "$work/origin/gra/src/battle"
echo "export {};" > "$work/origin/gra/src/battle/battleScene.ts"
git -C "$work/origin" add gra
git -C "$work/origin" -c user.name=test -c user.email=test@example.invalid commit -q -m old
echo "tip" > "$work/origin/tip.txt"
git -C "$work/origin" add tip.txt
git -C "$work/origin" -c user.name=test -c user.email=test@example.invalid commit -q -m tip
old_sha="$(git -C "$work/origin" rev-parse HEAD~1)"
old_control_sha="$(git -C "$work/origin" rev-parse HEAD)"
missing_sha="0123456789abcdef0123456789abcdef01234567"
git clone -q --depth=1 "file://$work/origin" "$work/clone"

write_list() { # write_list <file> <name> <sha> <jobs> <control>, CRLF line ends
  printf '# comment\r\n%s\t%s\t%s\tpurpose\t%s\r\n' "$2" "$3" "$4" "$5" > "$1"
}
write_list "$work/ok.tsv" old-pin "$old_sha" "frontend-v2" "gra/src/battle/battleScene.ts"
printf '%s\r\n' "" >> "$work/ok.tsv"
write_list "$work/tip.tsv" tip-pin "$old_control_sha" "rust-engine" "gra/src/battle/battleScene.ts"
write_list "$work/missing.tsv" gone-pin "$missing_sha" "frontend-v2" ""
write_list "$work/badcontrol.tsv" old-pin "$old_sha" "frontend-v2" "gra/src/battle/nope.ts"
write_list "$work/badsha.tsv" old-pin "${old_sha:0:9}" "frontend-v2" ""

cd "$work/clone" || exit 1
expect "fetch: pin of the job is fetched with --depth=1 and its control path exists (CRLF list)" 0 \
  bash "$script" fetch frontend-v2 --list "$work/ok.tsv"
expect "fetch: a pin the origin does not have is an error, not a skip" nonzero \
  bash "$script" fetch frontend-v2 --list "$work/missing.tsv"
expect "fetch: a missing control path is an error" nonzero \
  bash "$script" fetch frontend-v2 --list "$work/badcontrol.tsv"
expect "fetch: a job with no listed pin is an error, not an empty success" nonzero \
  bash "$script" fetch rust-engine --list "$work/ok.tsv"
expect "fetch: an abbreviated SHA in the list is an error" nonzero \
  bash "$script" fetch frontend-v2 --list "$work/badsha.tsv"
expect "fetch: a job with no pin of its own is an error" nonzero \
  bash "$script" fetch frontend-v2 --list "$work/tip.tsv"
# The script prints "web pin <name> ..." right before its git fetch, and only for entries of the job: no such line = no fetch.
if grep -q '^web pin tip-pin ' "$work/out"; then
  echo "FAIL fetch: the pin of another job was fetched for this job"; cat "$work/out"
  failures=$((failures + 1))
else
  echo "ok   fetch: the pin of another job is not fetched for this job (no 'web pin' line for it)"
fi

if [ "$(bash "$script" sha old-pin --list "$work/ok.tsv" 2>/dev/null)" = "$old_sha" ]; then
  echo "ok   sha: prints the full SHA of the named entry"
else
  echo "FAIL sha: wrong output for old-pin"
  failures=$((failures + 1))
fi
expect "sha: an unknown name is an error" nonzero bash "$script" sha no-such-pin --list "$work/ok.tsv"

if [ "$failures" -ne 0 ]; then
  echo "web-pins tests: $failures failure(s)"
  exit 1
fi
echo "web-pins tests: all passed"
