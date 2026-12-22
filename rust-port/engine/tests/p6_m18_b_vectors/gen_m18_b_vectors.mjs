// P6.M18-B - full-map vector generator from the RUNNING web generator (pin 07d2fbd72).
//
// Usage (temporary directory outside the repo; no build inside gra/):
//   git archive 07d2fbd72 gra/src gra/data | tar -x -C <DIR>
//   ESBUILD=<path to node_modules/esbuild> node gen_m18_b_vectors.mjs <DIR>/gra/src <out.json> [big]
//
// The script copies `map/generator.ts` to `map/generator.m18b.ts` (inside <DIR>, never in the repo)
// and applies one textual patch: `const rand = mulberry32(effectiveSeed);` -> counting wrapper.
// `generateMap` then runs to completion (generator.ts:150-742) with default `genOpts` and the
// default river switch (no `location`/`localStorage` in node: enabled, phase `main+medium`).
// Output per case: terrain/overlay (one char per hex in Object.keys order), river flags and edges,
// deposits (`zloze`/`zlozeMinEra`), villages, riverPaths/riverPathKinds, startPositions, rand calls.

import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { pathToFileURL } from 'node:url';

const PIN = '07d2fbd72';
const TYPES = ['kontynenty', 'pangea', 'wyspy', 'ziemia'];
const SEEDS = [1234, 987654];

const [, , srcDir, outArg, mode] = process.argv;
if (!srcDir || !outArg) {
  console.error('usage: ESBUILD=<esbuild module dir> node gen_m18_b_vectors.mjs <gra/src> <out.json> [big]');
  process.exit(2);
}
const CASES = mode === 'big'
  ? [{ typ: 'kontynenty', seed: 1234, width: 168, height: 120 }]
  : TYPES.flatMap((typ) => SEEDS.map((seed) => ({ typ, seed, width: 76, height: 52 })));

const T_CODE = {
  morze: 'S', plytkie_morze: 's', laka: 'L', rownina: 'R', pustynia: 'P', wzgorza: 'W', gory: 'G', polarny: 'X',
};
const O_CODE = {
  brak: '.', las: 'F', zloze_gliny: 'c', zloze_rudy: 'o', zloze_konia: 'h', zloze_owiec: 'w', zloze_bydla: 'b', zloze_lamy: 'l',
};

const genPath = path.join(srcDir, 'map', 'generator.ts');
let src = fs.readFileSync(genPath, 'utf8');
const RAND = 'const rand = mulberry32(effectiveSeed);';
if (src.split(RAND).length !== 2) throw new Error('patch anchor not unique');
src = src.replace(
  RAND,
  'const __rand0 = mulberry32(effectiveSeed); const rand = () => { (globalThis as any).__m18rc++; return __rand0(); };',
);
const patched = path.join(srcDir, 'map', 'generator.m18b.ts');
fs.writeFileSync(patched, src);

const esbuild = await import(pathToFileURL(path.join(process.env.ESBUILD ?? 'esbuild', 'lib', 'main.js')).href);
const outFile = path.join(fs.mkdtempSync(path.join(os.tmpdir(), 'm18b-')), 'gen.mjs');
await esbuild.build({
  stdin: { contents: "export { generateMap } from './map/generator.m18b.ts';", resolveDir: srcDir, loader: 'ts' },
  bundle: true, format: 'esm', platform: 'node', outfile: outFile, logLevel: 'error',
});
const { generateMap } = await import(pathToFileURL(outFile).href);

const cases = [];
for (const { typ, seed, width, height } of CASES) {
  globalThis.__m18rc = 0;
  const info = console.info;
  console.info = () => {};
  const t0 = Date.now();
  let map;
  try {
    map = generateMap(width, height, seed, typ);
  } finally {
    console.info = info;
  }
  const ms = Date.now() - t0;
  const hexes = map.hexes;
  const keys = Object.keys(hexes);
  let terrain = '';
  let overlay = '';
  let river = '';
  const edges = [];
  const deposits = [];
  const villages = [];
  keys.forEach((k, i) => {
    const h = hexes[k];
    const t = T_CODE[h.terenBazowy];
    const o = O_CODE[h.nakladka];
    if (!t || !o) throw new Error(`unknown code ${h.terenBazowy}/${h.nakladka}`);
    terrain += t;
    overlay += o;
    river += h.rzeka?.obecna ? '1' : '0';
    if (h.rzeka?.obecna && h.rzeka.krawedzie?.length) edges.push(`${i}:${h.rzeka.krawedzie.join(',')}`);
    if (h.zloze != null || h.zlozeMinEra != null) deposits.push(`${i}:${h.zloze ?? ''}:${h.zlozeMinEra ?? ''}`);
    if (h.wioska?.istnieje) villages.push(k);
  });
  const paths = map.riverPaths.map((p) => p.map((c) => `${c.q},${c.r}`).join(';'));
  const starts = map.startPositions.map((p) => `${p.q},${p.r}`);
  cases.push({
    typ, seed, width, height, webMs: ms, randCalls: globalThis.__m18rc,
    keysFirst: keys[0], keysLast: keys[keys.length - 1], count: keys.length,
    terrain, overlay, river, edges, deposits, villages, paths, kinds: map.riverPathKinds, starts,
  });
  console.log(`${typ}/${seed} ${width}x${height}: ${ms} ms, rand=${globalThis.__m18rc}, paths=${paths.length}`);
}
fs.writeFileSync(outArg, JSON.stringify({ pin: PIN, stop: 'generator.ts:742 (full generateMap)', cases }) + '\n');
console.log(`ok: ${cases.length} cases -> ${outArg}`);
