// Overlay deposits (`hex.nakladka` = clay / horses) from the RUNNING web code @07d2fbd72, for the golden
// seeds. Topic: R-CLAUDE-D4-ZLOZA-NAKLADKA-STAN-20261231. Consumer: ../p6_d4_overlay_deposits.rs.
//
// Usage (temporary directories outside the repo; no build inside gra/):
//   git archive 07d2fbd72f758705f8e1d59cc4968027ffbafe75 gra/src gra/data | tar -x -C <DIR>
//   npm i --prefix <TOOL> esbuild
//   TOOL=<TOOL> node gen_overlay_deposits.mjs <DIR>/gra/src <out.json>
//
// Seeds, sizes, world types and `genOpts` are read from the golden vectors
// (`../p6_d4_golden_maps_vectors/web-d4-*.json`, recorded from the real wizard). Every map is checked
// against the `overlay` part hash stored there, so these vectors describe the same maps.

import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { createRequire } from 'node:module';
import { fileURLToPath, pathToFileURL } from 'node:url';

const PIN = '07d2fbd72f758705f8e1d59cc4968027ffbafe75';
const [, , srcArg, outArg] = process.argv;
if (!srcArg || !outArg || !process.env.TOOL) {
  console.error('usage: TOOL=<dir with node_modules> node gen_overlay_deposits.mjs <gra/src> <out.json>');
  process.exit(2);
}
const here = path.dirname(fileURLToPath(import.meta.url));
const srcDir = path.resolve(srcArg);
const tool = createRequire(path.join(path.resolve(process.env.TOOL), 'noop.js'));
const esbuild = tool('esbuild');
const bundle = path.join(fs.mkdtempSync(path.join(os.tmpdir(), 'd4-overlay-')), 'web.mjs');
await esbuild.build({
  stdin: {
    contents: "export { generujSwiat, rozmiarFromMenuLabel } from './map/generator';",
    resolveDir: srcDir,
    loader: 'ts',
  },
  bundle: true,
  format: 'esm',
  platform: 'node',
  outfile: bundle,
  logLevel: 'error',
});
const web = await import(pathToFileURL(bundle).href);

function fnv1a64(text) {
  let hash = 0xcbf29ce484222325n;
  for (const byte of Buffer.from(text, 'utf8')) {
    hash = ((hash ^ BigInt(byte)) * 0x100000001b3n) & 0xffffffffffffffffn;
  }
  return hash.toString(16).padStart(16, '0');
}
if (fnv1a64('foobar') !== '85944171f73967e8') throw new Error('fnv1a64');

const cases = [];
for (const file of ['web-d4-76x52.json', 'web-d4-108x74.json', 'web-d4-168x120.json']) {
  const golden = JSON.parse(fs.readFileSync(path.join(here, '..', 'p6_d4_golden_maps_vectors', file), 'utf8'));
  if (golden.pin !== PIN) throw new Error(`${file}: pin ${golden.pin}`);
  for (const c of golden.cases) {
    const { info, log } = console;
    console.info = console.log = () => {};
    let map;
    try {
      map = web.generujSwiat(c.seed, web.rozmiarFromMenuLabel(c.genOpts.mapSizeMenuLabel), c.typ, c.genOpts);
    } finally {
      console.info = info;
      console.log = log;
    }
    const entries = Object.entries(map.hexes);
    const overlayPart = entries.map(([k, h]) => `${k}=${h.nakladka}\n`).join('');
    if (fnv1a64(overlayPart) !== c.parts.overlay) throw new Error(`${file} ${c.typ}/${c.seed}: overlay hash differs`);
    const overlays = entries
      .filter(([, h]) => h.nakladka !== 'brak' && h.nakladka !== 'las')
      .map(([k, h]) => `${k}:${h.nakladka}`);
    const count = (n) => overlays.filter((o) => o.endsWith(n)).length;
    console.log(`${golden.size} ${c.typ}/${c.seed}: clay=${count('zloze_gliny')} horses=${count('zloze_konia')} all=${overlays.length}`);
    cases.push({ size: golden.size, typ: c.typ, seed: c.seed, genOpts: c.genOpts, overlays: overlays.join(';') });
  }
}
fs.writeFileSync(outArg, `{"pin":"${PIN}","cases":[\n${cases.map((c) => JSON.stringify(c)).join(',\n')}\n]}\n`);
console.log(`ok -> ${outArg} (${fs.statSync(outArg).size} B)`);
