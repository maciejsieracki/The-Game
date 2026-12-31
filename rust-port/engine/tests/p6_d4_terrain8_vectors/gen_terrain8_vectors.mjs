// R-CLAUDE-D4-TERENY-8 - terrain vectors from the RUNNING web code (pin 07d2fbd72).
//
// Usage (temporary directory outside the repo; no build inside gra/):
//   git archive 07d2fbd72 gra/src gra/data | tar -x -C <DIR>
//   ESBUILD=<path to node_modules/esbuild> node gen_terrain8_vectors.mjs <DIR>/gra <out.json>
//
// `terrains`: every `TerenBazowy` with and without the forest overlay (no river): `terrainMoveCost` after
// `configureTerrainMovement` with `terrain-movement.json` (as `main.ts:1963`; `null` = Infinity),
// `canFoundCity` on an empty map, `terrainDefenseMult` (map siege) and `terrainDefenseMultiplier` (map battle,
// infantry and ranged attacker) for the `terenBazowy` string.
// `founding`: `decideAITurn` on seeded maps of all 8 terrains; only the `foundCityAt` commands are kept.
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { pathToFileURL } from 'node:url';

const PIN = '07d2fbd72f758705f8e1d59cc4968027ffbafe75';
const [, , webRoot, outArg] = process.argv;
if (!webRoot || !outArg) throw new Error('usage: ESBUILD=<module dir> node gen_terrain8_vectors.mjs <gra> <out.json>');
const THREE_STUB = `
class S { constructor() { return new Proxy(this, { get: (t, k) => (k in t ? t[k] : () => new S()) }); } }
module.exports = Object.create(new Proxy({}, { get: () => S }));`;
const esbuild = await import(pathToFileURL(path.join(process.env.ESBUILD ?? 'esbuild', 'lib', 'main.js')).href);
const outFile = path.join(fs.mkdtempSync(path.join(os.tmpdir(), 'd4t8-')), 'web.mjs');
await esbuild.build({
  stdin: {
    contents: [
      "export { decideAITurn } from './game/ai';",
      "export { resetHomeWarMemory } from './game/ai-war-home-defense';",
      "export { loadGameData } from './data/loader';",
      "export { terrainMoveCost, configureTerrainMovement } from './units/setup';",
      "export { canFoundCity } from './game/cities';",
      "export { terrainDefenseMult } from './game/siege';",
      "export { terrainDefenseMultiplier } from './game/combat';",
      "export { TerenBazowy } from './types/hex';",
    ].join('\n'),
    resolveDir: path.join(webRoot, 'src'),
    loader: 'ts',
  },
  // `three` only draws; the exported rules never call it.
  plugins: [{
    name: 'three-stub',
    setup(build) {
      build.onResolve({ filter: /^three($|\/)/ }, () => ({ path: 'three', namespace: 'stub' }));
      build.onLoad({ filter: /.*/, namespace: 'stub' }, () => ({ contents: THREE_STUB, loader: 'js' }));
    },
  }],
  bundle: true, format: 'esm', platform: 'node', outfile: outFile, logLevel: 'error',
});
const web = await import(pathToFileURL(outFile).href);
for (const k of ['log', 'info', 'warn']) console[k] = () => {};
const data = web.loadGameData();
const read = (f) => JSON.parse(fs.readFileSync(path.join(webRoot, 'data', f), 'utf8'));
const movement = read('terrain-movement.json');
web.configureTerrainMovement(movement.costs, movement.forestExtra);
const terrainCombat = read('terrain-combat.json');

const hexOf = (q, r, teren, las) => ({
  coords: { q, r }, terenBazowy: teren, nakladka: las ? 'las' : 'brak', ulepszenie: 'brak', wlasciciel: null,
  wioska: { istnieje: false, ludnosc: 0 }, widocznosc: {}, rzeka: { obecna: false },
});

const terrains = [];
for (const teren of Object.values(web.TerenBazowy)) {
  for (const las of [false, true]) {
    const hex = hexOf(0, 0, teren, las);
    const cost = web.terrainMoveCost(hex);
    terrains.push({
      teren, las,
      moveCost: Number.isFinite(cost) ? cost : null,
      canFoundCity: web.canFoundCity(0, 0, [], { szerokoscQ: 1, wysokoscR: 1, hexes: { '0,0': hex } }).ok,
      siegeDefence: web.terrainDefenseMult(teren),
      battleDefenceInfantry: web.terrainDefenseMultiplier(teren, 'Linia', terrainCombat),
      battleDefenceRanged: web.terrainDefenseMultiplier(teren, 'Dystans', terrainCombat),
    });
  }
}

// Grid letters: capital = bare terrain, small = with forest; C = shallow sea, S = deep sea.
const LETTERS = {
  L: ['laka'], R: ['rownina'], W: ['wzgorza'], G: ['gory'], P: ['pustynia'], X: ['polarny'], C: ['plytkie_morze'], S: ['morze'],
  l: ['laka', true], r: ['rownina', true], w: ['wzgorza', true],
};
function rng(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = Math.imul(a ^ (a >>> 15), a | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
const SIZE = 14;
const POOLS = ['LRWGPXCSlrw', 'RWGPXXXX', 'XXXXXXXXXG', 'GPPPXS', 'XXXXXXXXXXL', 'PGCSw'];
const founding = [];
for (let i = 0; i < 48; i += 1) {
  const rand = rng(900 + i);
  const pool = POOLS[i % POOLS.length];
  const grid = Array.from({ length: SIZE }, () => Array.from({ length: SIZE }, () => pool[Math.floor(rand() * pool.length)]).join(''));
  const hasCity = Math.floor(i / POOLS.length) % 2 === 1;
  const cities = [[11, 1, 0, 0, 1]];
  if (hasCity) cities.push([10, 2, 7, 7, 20]);
  const units = [[1, 2, 7, 7]];
  // An owner with a city reaches the score threshold only on a power-goal turn (rank > 1, every 4th turn).
  const turn = 4 * (2 + Math.floor(rand() * 14));
  const hexes = {};
  grid.forEach((row, r) => [...row].forEach((ch, q) => { hexes[`${q},${r}`] = hexOf(q, r, ...LETTERS[ch]); }));
  const praca = 500;
  web.resetHomeWarMemory();
  const commands = web.decideAITurn(
    2,
    units.map(([id, ownerId, q, r]) => ({ id: String(id), ownerId, typeId: 'Wojownik', category: 'miecznik', q, r, ruch: 2, ruchLeft: 2 })),
    cities.map(([id, ownerId, q, r, population]) => ({ id: String(id), ownerId, q, r, name: `C${id}`, population })),
    { szerokoscQ: SIZE, wysokoscR: SIZE, hexes, seed: 1, rzeki: [] },
    data,
    { currentTurn: turn, powerRank: 2, canEngageOwner: () => false, atWarWithCiv: false, capitalCityId: hasCity ? '10' : undefined, pracaAvailable: praca, cityBuildings: {}, civEra: 1 },
  );
  founding.push({ turn, praca, grid, cities, units, web: commands.filter((c) => c.type === 'foundCityAt').map((c) => [c.q, c.r]) });
}
fs.writeFileSync(outArg, `${JSON.stringify({ pin: PIN, terrains, founding }, null, 1)}\n`);
