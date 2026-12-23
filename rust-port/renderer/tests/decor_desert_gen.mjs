// R-CLAUDE-R3D-DEKOR-PARYTET-20261223: generator of the desert decor
// placement vectors (dunes + oases of `Pustynia` hexes, roblox style).
//
// Usage: node decor_desert_gen.mjs <work-dir>
//   <work-dir> = the web_compare work dir (`tools/web_compare/build-web.sh`:
//   `gra/` of pin 07d2fbd72 extracted with `git archive`, node_modules
//   installed). Writes tests/decor_desert_vectors/vectors.json.
//
// It EXECUTES the pin modules (`buildStyleDune`, `buildOaza`, `rotacjaOazy`,
// `terrainVisualForStyle` path via `ROBLOX` top Y, `axialToWorld`) and the
// loop body of `gra/src/render/scene.ts:2568-2607` (styled branch) with the
// scene LCG `:2041-2045`, copied verbatim below.
import { execFileSync } from 'node:child_process';
import { writeFileSync, mkdirSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const work = process.argv[2];
if (!work) { console.error('usage: decor_desert_gen.mjs <work-dir>'); process.exit(2); }
const here = dirname(fileURLToPath(import.meta.url));
const entry = join(work, 'gra/src/__decor_desert_gen.ts');
writeFileSync(entry, `
import * as THREE from 'three';
import { buildStyleDune, terrainVisualForStyle } from './render/mapRenderStyle';
import { buildOaza, rotacjaOazy } from './render/oaza-pustynia';
import { axialToWorld, HEX_R } from './render/hexutil';
import { TerenBazowy } from './types/hex';

function grid(w: number, h: number): Array<{ q: number; r: number; t: TerenBazowy }> {
  const out = [];
  for (let r = 0; r < h; r++) for (let q = 0; q < w; q++) {
    const t = ((q * 7 + r * 3) % 4 === 0) ? TerenBazowy.Laka : TerenBazowy.Pustynia;
    out.push({ q, r, t });
  }
  return out;
}
function mats(g: THREE.Object3D): number[][] {
  g.updateMatrixWorld(true);
  const m: number[][] = [];
  g.traverse((o) => { m.push(Array.from(o.matrixWorld.elements)); });
  return m;
}
const cases = [];
for (const seed of [12345, -987654, 0]) {
  const R = HEX_R;
  // scene.ts:2041-2045
  let rndState = seed;
  const rnd = () => {
    rndState = (Math.imul(rndState, 1664525) + 1013904223) >>> 0;
    return rndState / 4294967296;
  };
  const overlays = [];
  for (const hex of grid(16, 12)) {
    const t = hex.t;
    const vis = terrainVisualForStyle(t, 'roblox', { height: 0, yOffset: 0 });
    const { x, z } = axialToWorld(hex.q, hex.r, R);
    // scene.ts:2568-2576 (useStyledDecor)
    if (t === TerenBazowy.Pustynia) {
      const q = hex.q, r = hex.r;
      const dune = buildStyleDune('roblox', q, r, x, z, vis.height + vis.yOffset, seed, R);
      if (dune) overlays.push({ kind: 'dune', q, r, matrices: mats(dune) });
    }
    // scene.ts:2594-2607 (useStyledDecor)
    if (t === TerenBazowy.Pustynia) {
      const oasisRoll = rnd();
      if (oasisRoll < 1.0 / 6.0) {
        const baseY = vis.height + vis.yOffset;
        const palmCount = oasisRoll < 1.0 / 12.0 ? 1 : 2;
        const oasis = buildOaza();
        oasis.position.set(x, baseY, z);
        oasis.rotation.y = rotacjaOazy(hex.q, hex.r, seed);
        const all = mats(oasis);
        // buildOaza() itself is verified node by node in decor_web_parity.rs;
        // here the root transform (placement) and the node count.
        overlays.push({ kind: 'oasis', q: hex.q, r: hex.r, nodes: all.length, matrices: [all[0]] });
        for (let i = 0; i < palmCount; i++) { rnd(); rnd(); }
      }
    }
  }
  cases.push({ seed, width: 16, height: 12, overlays });
}
(globalThis as any).__out = JSON.stringify({ pin: '07d2fbd72', cases });
`);
const bundle = join(work, 'decor_desert_gen.js');
execFileSync(join(work, 'gra/node_modules/.bin/esbuild'),
  [entry, '--bundle', '--format=iife', '--platform=node', `--outfile=${bundle}`, '--log-level=error',
   '--loader:.png=dataurl', '--loader:.jpg=dataurl', '--loader:.svg=text', '--loader:.glb=dataurl',
   '--define:import.meta.env.DEV=false'], { cwd: join(work, 'gra') });
const out = execFileSync(process.execPath, ['-e', `require(${JSON.stringify(bundle)}); process.stdout.write(globalThis.__out);`],
  { maxBuffer: 1 << 28 }).toString();
mkdirSync(join(here, 'decor_desert_vectors'), { recursive: true });
writeFileSync(join(here, 'decor_desert_vectors/vectors.json'), out + '\n');
const parsed = JSON.parse(out);
console.log(parsed.cases.map((c) => `seed ${c.seed}: ${c.overlays.filter((o) => o.kind === 'dune').length} dunes, ${c.overlays.filter((o) => o.kind === 'oasis').length} oases`).join('\n'));
