#!/bin/bash
# Sekwencyjne pomiary czasu generowania map (jeden proces naraz).
# usage: drive.sh <worktreeDir>
WT="$1"
S=/tmp/claude-0/-home-user-The-Game/cbf4a126-dca3-5f50-bfb0-2a747b18a590/scratchpad/tm
OUT="$S/results.jsonl"
LOG="$S/drive.log"
GRA="$WT/gra"
cd "$WT" || exit 1

wait_load() {
  # czeka do 6 min, az load 1-min < 4.5; zwraca aktualny load
  for i in $(seq 1 18); do
    L=$(cut -d' ' -f1 /proc/loadavg)
    if awk -v l="$L" 'BEGIN{exit !(l < 4.5)}'; then break; fi
    sleep 20
  done
  cut -d' ' -f1 /proc/loadavg
}

measure_state() {
  local label="$1" sha="$2"
  echo "[$(date -u +%T)] STATE $label $sha load_before=$(wait_load)" >> "$LOG"
  git checkout -q -f --detach "$sha" || { echo "CHECKOUT FAIL $label" >> "$LOG"; return; }
  node "$S/build.cjs" "$GRA" "$S/b-$label.cjs" >> "$LOG" 2>&1 || { echo "BUILD FAIL $label" >> "$LOG"; return; }
  run_cfgs "$label"
}

run_cfgs() {
  local label="$1"
  local cfg
  for cfg in "pangea Standardowy high 42 r1" "pangea Standardowy high 42 r2" \
             "pangea Standardowy medium 42 r1" "pangea Standardowy medium 42 r2" \
             "kontynenty Standardowy high 42 r1" "kontynenty Mały high 42 r1"; do
    set -- $cfg
    local typ="$1" size="$2" riv="$3" seed="$4" rep="$5"
    # size zawiera spacje? nie (Standardowy, Mały)
    local res
    res=$(timeout 900 node "$S/run.cjs" "$S/b-$label.cjs" "$typ" "$size" "$riv" "$seed" 2>>"$S/stderr.log" | grep '^{' | tail -1)
    if [ -z "$res" ]; then res='{"error":"no-output"}'; fi
    echo "{\"state\":\"$label\",\"rep\":\"$rep\",\"row\":$res}" >> "$OUT"
    echo "[$(date -u +%T)] DONE $label $typ $size $riv $rep" >> "$LOG"
  done
}

: > "$LOG"
: > "$OUT"
echo "START $(date -u +%T)" >> "$LOG"
measure_state P0 64c151a51
measure_state P1 37f29ca5daa2038d57a5bfad5ea5467aa864bdd0
measure_state P2 9cb3e1b61c5bf483104c12dc01f73413019dd2e3
measure_state P3 6129d31521e8a81bd5ca2494ea0c35bd03e222ab
measure_state P4 3eb8d8bd9332d82040bd89fc721ce5d502410009
measure_state P5 0d3b4cdf0d2a858d5b98f5370c89ba4512fef425

# Kandydaci na bazie P0 (cherry-pick bez commitu; konflikt = NIE ZMIERZONO)
for pair in "SEED1ND 86932f8fd7e1c6b3a2aff5e194562f3fb84f0d66" "RIVSLOW 227ffc9e1c8de8cec8ff3a8dd4273893a4ba0689"; do
  set -- $pair
  name="$1"; sha="$2"
  git checkout -q -f --detach 64c151a51
  if git cherry-pick -n "$sha" >> "$LOG" 2>&1; then
    echo "[$(date -u +%T)] CHERRY OK $name on P0 load_before=$(wait_load)" >> "$LOG"
    node "$S/build.cjs" "$GRA" "$S/b-P0+$name.cjs" >> "$LOG" 2>&1 && run_cfgs "P0+$name"
  else
    echo "[$(date -u +%T)] CHERRY CONFLICT $name on P0 -> NIE ZMIERZONO" >> "$LOG"
    git cherry-pick --abort >/dev/null 2>&1 || true
  fi
  git reset -q --hard
  git checkout -q -f --detach 64c151a51
done
echo "END $(date -u +%T)" >> "$LOG"
