#!/bin/bash
# Bisekcja fazy "starts" na lancuchu 839d7e7de..6129d3152 (pierwszy rodzic) + kontrola bazy P1 (4aadd3f01).
# usage: bisect.sh <worktreeDir> <shaListFile> <outJsonl>
WT="$1"; LIST="$2"; OUT="$3"
S=/tmp/claude-0/-home-user-The-Game/cbf4a126-dca3-5f50-bfb0-2a747b18a590/scratchpad/tm
GRA="$WT/gra"
cd "$WT" || exit 1
: > "$OUT"
while read -r tag sha; do
  [ -z "$tag" ] && continue
  git checkout -q -f --detach "$sha" || { echo "CHECKOUT FAIL $tag" >> "$S/bisect.log"; continue; }
  node "$S/build.cjs" "$GRA" "$S/bs-$tag.cjs" >> "$S/bisect.log" 2>&1 || { echo "BUILD FAIL $tag" >> "$S/bisect.log"; continue; }
  res=$(timeout 900 node "$S/run.cjs" "$S/bs-$tag.cjs" pangea Standardowy high 42 2>>"$S/bisect.err" | grep '^{' | tail -1)
  [ -z "$res" ] && res='{"error":"no-output"}'
  echo "{\"tag\":\"$tag\",\"sha\":\"$sha\",\"row\":$res}" >> "$OUT"
  echo "[$(date -u +%T)] DONE $tag $sha" >> "$S/bisect.log"
done < "$LIST"
echo "END $(date -u +%T)" >> "$S/bisect.log"
