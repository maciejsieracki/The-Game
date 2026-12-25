#!/usr/bin/env bash
# Fetches the web pins of one CI job from the list .github/scripts/web-pins.tsv (R-CLAUDE-D5-CI-PINY-LISTA).
# Usage (run from the repository root, origin must be the repository that holds the pins):
#   bash .github/scripts/web-pins.sh fetch <job> [--list <file>]  fetch every pin of <job> with --depth=1 and check it is present
#   bash .github/scripts/web-pins.sh sha <name> [--list <file>]   print the full SHA of the entry <name>
# A pin that the server does not have is an error (exit 1), never a skip. Runs in bash on Linux and Windows (Git Bash);
# the list may have CRLF line ends.
set -euo pipefail

here="$(cd "$(dirname "$0")" && pwd)"
list="$here/web-pins.tsv"
command_name="${1:-}"
arg="${2:-}"
if [ "${3:-}" = "--list" ]; then
  list="${4:?--list needs a file}"
elif [ -n "${3:-}" ]; then
  echo "web-pins.sh: unknown argument: $3" >&2
  exit 2
fi
[ -n "$arg" ] || { echo "usage: web-pins.sh fetch <job> | sha <name> [--list <file>]" >&2; exit 2; }
[ -f "$list" ] || { echo "web-pins.sh: list not found: $list" >&2; exit 2; }

# Prints the entries of the list: name, sha, jobs, purpose, control (tab-separated, no comments, no CR).
entries() {
  sed -e 's/\r$//' "$list" | awk -F'\t' '$0 !~ /^#/ && NF >= 4 { print }'
}

case "$command_name" in
  sha)
    found=""
    while IFS=$'\t' read -r name sha _rest; do
      if [ "$name" = "$arg" ]; then
        found="$sha"
      fi
    done < <(entries)
    [ -n "$found" ] || { echo "web-pins.sh: no entry named '$arg' in $list" >&2; exit 1; }
    printf '%s\n' "$found"
    ;;
  fetch)
    count=0
    while IFS=$'\t' read -r name sha jobs _purpose control; do
      case ",$jobs," in
        *",$arg,"*) ;;
        *) continue ;;
      esac
      if ! [[ "$sha" =~ ^[0-9a-f]{40}$ ]]; then
        echo "::error::web-pins: '$name' is not a full lowercase SHA: '$sha'" >&2
        exit 1
      fi
      echo "web pin $name $sha (job $arg)"
      git fetch --no-tags --depth=1 origin "$sha"
      git cat-file -e "$sha^{commit}"
      if [ -n "$control" ]; then
        git cat-file -e "$sha:$control"
      fi
      count=$((count + 1))
    done < <(entries)
    if [ "$count" -eq 0 ]; then
      echo "::error::web-pins: no pin is listed for job '$arg' in $list" >&2
      exit 1
    fi
    echo "web-pins: $count pin(s) for job $arg fetched and present"
    ;;
  *)
    echo "usage: web-pins.sh fetch <job> | sha <name> [--list <file>]" >&2
    exit 2
    ;;
esac
