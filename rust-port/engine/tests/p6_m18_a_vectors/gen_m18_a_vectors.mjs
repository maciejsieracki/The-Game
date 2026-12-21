// P6.M18-A - vector generator from the RUNNING web generator (pin 07d2fbd72).
//
// Usage (temporary directory outside the repo; no build inside gra/):
//   git archive 07d2fbd72 gra/src gra/data | tar -x -C <DIR>
//   ESBUILD=<path to node_modules/esbuild> node gen_m18_a_vectors.mjs <DIR>/gra/src <out.json>
//
// The script copies `map/generator.ts` to `map/generator.m18.ts` (inside <DIR>, never in the repo),
// applies two textual patches and bundles it with esbuild:
//   1. `const rand = mulberry32(effectiveSeed);` -> counting wrapper (number of rand() calls),
//   2. before `reportMapGenPhase(onProgress, 5, MAP_GEN_PHASE_LABELS.coast, 100);`
//      (generator.ts:478, end of pass 3h-coast) a stop hook: the hexes are snapshotted and a
//      sentinel is thrown, so passes from 3h (rivers) onward never run.
// Output per case: terrain (one char per hex in Object.keys order), overlay, rand call count.

import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { pathToFileURL } from 'node:url';

const PIN = '07d2fbd72';
const TYPES = ['kontynenty', 'pangea', 'wyspy', 'ziemia'];
const SEEDS = [1234, 987654];
const WIDTH = 76;
const HEIGHT = 52;

const [, , srcDir, outArg] = process.argv;
if (!srcDir || !outArg) {
  console.error('usage: ESBUILD=<esbuild module dir> node gen_m18_a_vectors.mjs <gra/src> <out.json>');
  process.exit(2);
}

const T_CODE = {
  morze: 'S', plytkie_morze: 's', laka: 'L', rownina: 'R', pustynia: 'P', wzgorza: 'W', gory: 'G', polarny: 'X',
};
const O_CODE = {
  brak: '.', las: 'F', zloze_gliny: 'c', zloze_rudy: 'o', zloze_konia: 'h', zloze_owiec: 'w', zloze_bydla: 'b', zloze_lamy: 'l',
};

const genPath = path.join(srcDir, 'map', 'generator.ts');
let src = fs.readFileSync(genPath, 'utf8');
const RAND = 'const rand = mulberry32(effectiveSeed);';
const STOP = 'reportMapGenPhase(onProgress, 5, MAP_GEN_PHASE_LABELS.coast, 100);';
if (src.split(RAND).length !== 2 || src.split(STOP).length !== 2) throw new Error('patch anchors not unique');
src = src.replace(
  RAND,
  'const __rand0 = mulberry32(effectiveSeed); const rand = () => { (globalThis as any).__m18rc++; return __rand0(); };',
);
src = src.replace(
  STOP,
  '(globalThis as any).__m18hexes = hexes; throw new Error("__M18_STOP_3H");\n  ' + STOP,
);
const patched = path.join(srcDir, 'map', 'generator.m18.ts');
fs.writeFileSync(patched, src);

const esbuild = await import(pathToFileURL(path.join(process.env.ESBUILD ?? 'esbuild', 'lib', 'main.js')).href);
const outFile = path.join(fs.mkdtempSync(path.join(os.tmpdir(), 'm18a-')), 'gen.mjs');
await esbuild.build({
  stdin: { contents: "export { generateMap } from './map/generator.m18.ts';", resolveDir: srcDir, loader: 'ts' },
  bundle: true, format: 'esm', platform: 'node', outfile: outFile, logLevel: 'error',
});
const { generateMap } = await import(pathToFileURL(outFile).href);

const cases = [];
for (const typ of TYPES) {
  for (const seed of SEEDS) {
    globalThis.__m18rc = 0;
    globalThis.__m18hexes = null;
    const info = console.info;
    console.info = () => {};
    try {
      generateMap(WIDTH, HEIGHT, seed, typ);
      throw new Error('stop hook not reached');
    } catch (e) {
      if (!(e instanceof Error) || e.message !== '__M18_STOP_3H') throw e;
    } finally {
      console.info = info;
    }
    const hexes = globalThis.__m18hexes;
    const keys = Object.keys(hexes);
    let terrain = '';
    let overlay = '';
    for (const k of keys) {
      const t = T_CODE[hexes[k].terenBazowy];
      const o = O_CODE[hexes[k].nakladka];
      if (!t || !o) throw new Error(`unknown code ${hexes[k].terenBazowy}/${hexes[k].nakladka}`);
      terrain += t;
      overlay += o;
    }
    cases.push({ typ, seed, width: WIDTH, height: HEIGHT, randCalls: globalThis.__m18rc, keysFirst: keys[0], keysLast: keys[keys.length - 1], count: keys.length, terrain, overlay });
  }
}
fs.writeFileSync(outArg, JSON.stringify({ pin: PIN, stop: 'generator.ts:478 (after pass 3h-coast)', cases }, null, 1) + '\n');
console.log(`ok: ${cases.length} cases -> ${outArg}`);
