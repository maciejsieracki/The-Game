'use strict';
// usage: node mktrace.cjs <instrumentedGraDir> : adds per-round trace (TR) to enforceMaxDryLowlandPatches in an instrumented copy
const fs = require('fs');
const path = require('path');
const dir = process.argv[2];
const f = path.join(dir, 'src/map/gen-helpers.ts');
let s = fs.readFileSync(f, 'utf8');
const a = '    if (!anySuccess) break;\n  }\n}\n\nfunction findAllOversizedDryLandPatches(';
const n = s.split(a).length - 1;
if (n !== 1) throw new Error('anchor count ' + n);
s = s.replace(a, '    TR.push({ e: G.enf, round, n, anySuccess, size: maxDryLowlandPatchSize(massSet, gridCtx.hexes), sizes: oversized.map((p) => p.length).slice(0, 6), over: oversized.length });\n    if (!anySuccess) break;\n  }\n}\n\nfunction findAllOversizedDryLandPatches(');
s = 'export const TR: any[] = [];\n' + s;
fs.writeFileSync(f, s);
console.log('traced', f);
