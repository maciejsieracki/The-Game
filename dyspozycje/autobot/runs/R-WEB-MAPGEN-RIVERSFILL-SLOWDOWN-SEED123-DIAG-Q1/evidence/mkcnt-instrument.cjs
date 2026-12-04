'use strict';
// usage: node mkcnt.cjs <srcGraDir> <dstGraDir> : copies gra/src+data and instruments gen-helpers.ts with call counters (G)
const fs = require('fs');
const path = require('path');
const { execSync } = require('child_process');
const [srcGra, dstGra] = process.argv.slice(2);
fs.mkdirSync(dstGra, { recursive: true });
execSync(`cp -r ${srcGra}/src ${srcGra}/data ${dstGra}/`);
const f = path.join(dstGra, 'src/map/gen-helpers.ts');
let s = fs.readFileSync(f, 'utf8');
const rep = (a, b) => {
  const n = s.split(a).length - 1;
  if (n !== 1) throw new Error('anchor count ' + n + ': ' + a.slice(0, 80));
  s = s.replace(a, b);
};
rep('function tryPlaceGridSource(ctx: GridSourcePlaceCtx, sq: number, sr: number, massSet?: Set<string>): boolean {',
  'function tryPlaceGridSource(ctx: GridSourcePlaceCtx, sq: number, sr: number, massSet?: Set<string>): boolean {\n  G.tpg = (G.tpg || 0) + 1;');
rep("  const candidates = component\n    .filter(", "  G.tfr = (G.tfr || 0) + 1;\n  const candidates = component\n    .filter(");
rep('  const targets = new Set(mainKeys);', '  G.bmt = (G.bmt || 0) + 1;\n  const targets = new Set(mainKeys);');
rep('    const n = fillDryLowlandPatches(massSet, gridCtx, maxHex + 1, 6, true);', '    G.round = (G.round || 0) + 1;\n    const n = fillDryLowlandPatches(massSet, gridCtx, maxHex + 1, 6, true);');
rep('  for (let pass = 0; pass < maxPasses; pass++) {\n    let passPlaced = 0;', '  for (let pass = 0; pass < maxPasses; pass++) {\n    G.pass = (G.pass || 0) + 1;\n    let passPlaced = 0;');
rep('  const maxHex = MAX_DRY_LOWLAND_PATCH_HEXES;', '  G.enf = (G.enf || 0) + 1;\n  const maxHex = MAX_DRY_LOWLAND_PATCH_HEXES;');
s = 'export const G: Record<string, number> = {};\n' + s;
fs.writeFileSync(f, s);
console.log('instrumented', f);
