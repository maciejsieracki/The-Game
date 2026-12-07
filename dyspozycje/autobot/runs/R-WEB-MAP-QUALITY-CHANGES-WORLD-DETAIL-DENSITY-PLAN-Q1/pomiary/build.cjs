'use strict';
const fs = require('fs');
const path = require('path');
const esbuild = require('esbuild');
const S = __dirname;
const SRC = path.join(S, 'gra');
const variants = {
  base: (t) => t,
  k1w3: (t) => {
    const a = 'thickenCoastAndSmoothInlets(hexes, width, height, 2);';
    if (!t.includes(a)) throw new Error('K1 anchor');
    return t.replace(a, 'thickenCoastAndSmoothInlets(hexes, width, height, 3);');
  },
  k1w1: (t) => {
    const a = 'thickenCoastAndSmoothInlets(hexes, width, height, 2);';
    if (!t.includes(a)) throw new Error('K1 anchor');
    return t.replace(a, 'thickenCoastAndSmoothInlets(hexes, width, height, 1);');
  },
  k2b: null,
};
const entry = `import { generujSwiat } from '../src/map/generator';
import * as os from 'node:os';
const seed = Number(process.env.Q1_SEED);
const t0 = Date.now();
const map: any = generujSwiat(seed, 'standardowy', 'kontynenty', { worldDensity: { relief: 'high', rivers: 'high', forest: 'high', desert: 'high' } } as any);
const ms = Date.now() - t0;
const hexes = Object.values(map.hexes) as any[];
const counts: Record<string, number> = {};
for (const h of hexes) counts[h.terenBazowy] = (counts[h.terenBazowy] ?? 0) + 1;
console.log(JSON.stringify({ variant: process.env.Q1_VARIANT, seed, totalMs: ms, hexes: hexes.length, riverPaths: (map.riverPaths ?? []).length, load1: +os.loadavg()[0].toFixed(2), counts }));
`;
for (const name of Object.keys(variants)) {
  const dir = path.join(S, 'var', name);
  fs.rmSync(dir, { recursive: true, force: true });
  fs.mkdirSync(path.join(dir, 'tools'), { recursive: true });
  fs.cpSync(path.join(SRC, 'src'), path.join(dir, 'src'), { recursive: true });
  fs.cpSync(path.join(SRC, 'data'), path.join(dir, 'data'), { recursive: true });
  fs.writeFileSync(path.join(dir, 'tools', 'q1-entry.ts'), entry);
  const gen = path.join(dir, 'src/map/generator.ts');
  if (variants[name]) fs.writeFileSync(gen, variants[name](fs.readFileSync(gen, 'utf8')));
  if (name === 'k2b') {
    const gh = path.join(dir, 'src/map/gen-helpers.ts');
    const t = fs.readFileSync(gh, 'utf8');
    const re = /(export function removeInlandWaterPools\([\s\S]*?\): number \{)/;
    if (!re.test(t)) throw new Error('K2 anchor');
    fs.writeFileSync(gh, t.replace(re, '$1\n  return 0; // Q1 pomiar: wylaczenie usuwania wod srodladowych (granica dolna)'));
  }
  esbuild.buildSync({
    entryPoints: [path.join(dir, 'tools', 'q1-entry.ts')],
    bundle: true,
    platform: 'node',
    format: 'cjs',
    target: 'node18',
    outfile: path.join(S, 'bundles', name + '.cjs'),
    logLevel: 'warning',
    loader: { '.ts': 'ts', '.json': 'json' },
  });
  console.log('built', name);
}
