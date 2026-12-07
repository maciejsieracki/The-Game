#!/bin/bash
# Tworzy kopie gra/ (poza repo) z JEDNĄ mutacją każda. Źródło: base/gra (kopia kandydata dbf0f9f8e).
set -e
R=/tmp/claude-0/-home-user-The-Game/cbf4a126-dca3-5f50-bfb0-2a747b18a590/scratchpad/rv
mk() {
  local name=$1
  rm -rf "$R/$name"; mkdir -p "$R/$name/gra"
  cp -r "$R/base/gra/src" "$R/base/gra/data" "$R/base/gra/tsconfig.json" "$R/base/gra/.rv-entry.ts" "$R/$name/gra/"
  ln -sfn /home/user/The-Game/.claude/worktrees/wf_aa336b63-eff-3/gra/node_modules "$R/$name/gra/node_modules"
}
mk e1 && sed -i "s/if (tier === 'high') return 35;/if (tier === 'high') return 25;/" "$R/e1/gra/src/map/newGameMapDefaults.ts"
mk e2a && sed -i "s/export const RIVER_TREE_FULL_MIN_MASS_DEFAULT = 57;/export const RIVER_TREE_FULL_MIN_MASS_DEFAULT = 20;/" "$R/e2a/gra/src/map/riverGenSwitch.ts"
mk e2b && sed -i "s/export const RIVER_TREE_FULL_MIN_MASS_DEFAULT = 57;/export const RIVER_TREE_FULL_MIN_MASS_DEFAULT = 8;/" "$R/e2b/gra/src/map/riverGenSwitch.ts"
mk e3 && sed -i "s/    if (mass.length < 8) continue;/    if (mass.length < 5) continue;/" "$R/e3/gra/src/map/gen-helpers.ts"
mk e4 && sed -i "s/const tierCap = tier === 'low' ? 5 : tier === 'high' ? 6 : 6;/const tierCap = tier === 'low' ? 5 : tier === 'high' ? 12 : 6;/" "$R/e4/gra/src/map/newGameMapDefaults.ts"
for n in e1 e2a e2b e3 e4; do echo "== $n"; done
grep -c "return 25;" "$R/e1/gra/src/map/newGameMapDefaults.ts" || true
grep -c "= 20;" "$R/e2a/gra/src/map/riverGenSwitch.ts" || true
grep -c "= 8;" "$R/e2b/gra/src/map/riverGenSwitch.ts" || true
grep -c "mass.length < 5) continue" "$R/e3/gra/src/map/gen-helpers.ts" || true
grep -c "'high' ? 12" "$R/e4/gra/src/map/newGameMapDefaults.ts" || true
