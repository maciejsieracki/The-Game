#!/bin/bash
# Odtwarza pin hybrid2 i regeneruje q5, q6, empirefood (przepis R4: runs/R-RUSTPORT-REPIN-EKONOMIA-CERAMIKA-GARNCARSTWO-Q1).
# hybrid2 = web 180c08305 + terrain-improvements.ts z 247f1ef2a + trade-routes.ts i buildings.json z 4bbef081d.
# Dowod: drzewo 1ec5ddd3b60807e9b8f43d2100d4265aaeb22759, zapisane w dyspozycje/rust-port/p6/P6-REPIN-EKONOMII.md, par. 9.2.
# Uzycie: SCRATCH=<katalog poza repo> ESB=<esbuild/lib/main.js> ./regen-ekonomia-r3.sh
# Wynik: $SCRATCH/vec2/KONTROLA (jednostki sprzed repinu) i $SCRATCH/vec2/PIN (units.json z 07d2fbd72).
set -euo pipefail
R=$(git rev-parse --show-toplevel); S=${SCRATCH:?ustaw SCRATCH}; ESB=${ESB:?ustaw ESB}
mkdir -p "$S"
BAZA=180c0830504ad4fee99c7ccc1bd1337f8d6e4eb5; ERA=247f1ef2a49fa21b19f0c7d8d40c9283240d0b54
W638=638e90bea173e95e97b04919bc3c771741d6ed04; DRZEWO=1ec5ddd3b60807e9b8f43d2100d4265aaeb22759
for c in $BAZA $ERA $W638; do git -C "$R" cat-file -e "$c^{commit}" 2>/dev/null || git -C "$R" fetch -q --depth=1 origin "$c"; done
export GIT_INDEX_FILE="$S/hybrid2.idx"; rm -f "$GIT_INDEX_FILE"
git -C "$R" read-tree $BAZA
wstaw() { git -C "$R" update-index --cacheinfo "100644,$(git -C "$R" rev-parse "$1:$2"),$2"; }
wstaw $ERA gra/src/game/terrain-improvements.ts
wstaw 4bbef081d gra/src/game/trade-routes.ts
wstaw 4bbef081d gra/data/buildings.json
T=$(git -C "$R" write-tree); rm -f "$GIT_INDEX_FILE"; unset GIT_INDEX_FILE
[ "$T" = "$DRZEWO" ] || { echo "zle drzewo: $T"; exit 1; }
# Stale daty i autor: hash commita jest powtarzalny.
export GIT_AUTHOR_NAME=hybrid2 GIT_AUTHOR_EMAIL=hybrid2@invalid GIT_COMMITTER_NAME=hybrid2 GIT_COMMITTER_EMAIL=hybrid2@invalid
export GIT_AUTHOR_DATE='2026-11-08T00:00:00Z' GIT_COMMITTER_DATE='2026-11-08T00:00:00Z'
C=$(echo hybrid2 | git -C "$R" commit-tree "$T"); echo "hybrid2=$C"
Q=$R/dyspozycje/autobot/runs/R-RUSTPORT-REPIN-EKONOMIA-CERAMIKA-GARNCARSTWO-Q1
export R_WT=$R SCRATCH=$S NO_SEA_PATCH=1 PIN_REF=$C PIN_DATA=econ-params
sed "s/f873221ee/$C/g" "$Q/mk-r4-pins.sh" > "$S/mk.sh"; bash "$S/mk.sh"
sed "s#^ESB=.*#ESB=$ESB#" "$Q/regen-vectors-r4.sh" > "$S/regen.sh"
W=$S/web638/gra
P="gra/src/game/economy-upkeep.ts=$W/src/game/economy-upkeep.ts;gra/src/game/turn-economy.ts=$W/src/game/turn-economy.ts;gra/src/game/converters.ts=$S/converters-pin-foundry-old.ts"
for f in buildings tech wonders; do P="$P;gra/data/$f.json=$W/data/$f.json"; done
git -C "$R" show 07d2fbd72:gra/data/units.json > "$S/units-pin.json"
for v in q5 q6 empirefood; do
  PIN_SRC="$P" bash "$S/regen.sh" $v KONTROLA > "$S/KONTROLA-$v.log"
  PIN_SRC="$P;gra/data/units.json=$S/units-pin.json" bash "$S/regen.sh" $v PIN > "$S/PIN-$v.log"
done
echo "gotowe: $S/vec2/{KONTROLA,PIN}"
