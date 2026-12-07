#!/bin/bash
# Odtwarza kopie pomiarowe Q1 poza repo (repo nietkniete). Uruchamiac z korzenia repo.
# Wymaga: git, node, patch, npm (esbuild 0.24.0 instalowany lokalnie w $K/tools).
# Kopia base = gra/ z commita c3a84560a + hooki __TR (hooks.patch, bez wpisu `return 0; // nodel`);
# proto = base + patch-proto.cjs (v1); proto2 = proto + patch-proto2.cjs (v2).
set -euo pipefail
K=${Q1_KOPIA:-/tmp/claude-0/q1-kopia}
P=$(cd "$(dirname "$0")" && pwd)
BASE=c3a84560a7585e7f780695683676bb512297172b
rm -rf "$K"; mkdir -p "$K/tools"
git archive "$BASE" gra -o "$K/gra.tar"
for v in base proto proto2; do mkdir -p "$K/$v"; tar -x -f "$K/gra.tar" -C "$K/$v"; done
(cd "$K/base/gra" && patch -p1 -s < "$P/hooks.patch")
rm -rf "$K/proto" && cp -r "$K/base" "$K/proto"
(cd "$K/proto/gra" && node "$P/patch-proto.cjs" "$K/proto/gra")
rm -rf "$K/proto2" && cp -r "$K/proto" "$K/proto2"
(cd "$K/proto2/gra" && node "$P/patch-proto2.cjs" "$K/proto2/gra")
for v in base proto proto2; do cp "$P/entry.ts" "$K/$v/gra/tools/entry.ts"; done
(cd "$K/tools" && npm init -y >/dev/null && npm i esbuild@0.24.0 --silent)
mkdir -p "$K/bundles"
for v in base proto proto2; do
  node -e "require('$K/tools/node_modules/esbuild').buildSync({entryPoints:['$K/$v/gra/tools/entry.ts'],bundle:true,platform:'node',format:'cjs',target:'node18',outfile:'$K/bundles/$v.cjs',logLevel:'warning',loader:{'.ts':'ts','.json':'json'}})"
done
echo "odtworzono: $K/bundles/{base,proto,proto2}.cjs"
