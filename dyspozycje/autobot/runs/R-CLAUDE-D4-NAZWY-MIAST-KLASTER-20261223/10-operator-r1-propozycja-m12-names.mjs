// PROPOSAL (outside the allowlist): city names of tests/p6_m12_vectors/web-vectors.json from the web
// of the pin 07d2fbd72. The stored file comes from web 23dd158e9, which kept one set of used names per
// civilization. Every stored `spawn` case is run again on its stored map and options; only
// `slots[].nazwa` may change - any other difference stops the script.
//
// Usage: ESBUILD=<node_modules/esbuild> node <this file> <DIR>/gra/src <web-vectors.json> <out.json>
//   (DIR = git archive 07d2fbd72 gra/src gra/data | tar -x -C <DIR>)
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { pathToFileURL } from 'node:url';

const [, , srcDir, inFile, outFile] = process.argv;
const esbuild = await import(pathToFileURL(path.join(process.env.ESBUILD, 'lib', 'main.js')).href);
const bundle = path.join(fs.mkdtempSync(path.join(os.tmpdir(), 'd4cn-')), 'web.mjs');
await esbuild.build({
  stdin: { contents: "export { buildClusterSpawnPlan } from './map/cluster-spawn.ts';", resolveDir: srcDir, loader: 'ts' },
  bundle: true, format: 'esm', platform: 'node', outfile: bundle, logLevel: 'error',
});
const { buildClusterSpawnPlan } = await import(pathToFileURL(bundle).href);
const log = console.log;
for (const k of ['log', 'info', 'warn']) console[k] = () => {};

const readData = (f) => JSON.parse(fs.readFileSync(path.join(srcDir, '..', 'data', f), 'utf8'));
const full = { civs: readData('civs.json'), pools: readData('city-names-pools.json') };
function dataOf(limit) {
  if (limit === undefined) return full;
  const d = structuredClone(full);
  for (const c of d.civs.cywilizacje) c.nazwyMiast = c.nazwyMiast.slice(0, limit);
  for (const p of Object.values(d.pools)) p.miasta_cywilizacji = p.miasta_cywilizacji.slice(0, limit);
  return d;
}
const TERRAIN = {
  m: 'morze', p: 'plytkie_morze', l: 'laka', r: 'rownina', w: 'wzgorza', g: 'gory', u: 'pustynia', o: 'polarny',
};
function mapOf(rep) {
  const hexes = {};
  for (let i = 0; i < rep.w * rep.h; i++) {
    const [q, r] = [i % rep.w, Math.floor(i / rep.w)];
    hexes[`${q},${r}`] = { coords: { q, r }, terenBazowy: TERRAIN[rep.terrain[i]], rzeka: { obecna: rep.river[i] === '1' } };
  }
  return { szerokoscQ: rep.w, wysokoscR: rep.h, hexes };
}
const P = (h) => [h.q, h.r];
const withoutNames = (slots) => slots.map(({ nazwa, ...rest }) => rest);
function same(what, a, b) {
  if (JSON.stringify(a) !== JSON.stringify(b)) throw new Error(`${what}: more than the names differs`);
}

const text = fs.readFileSync(inFile, 'utf8');
const vectors = JSON.parse(text);
if (JSON.stringify(vectors) !== text.trimEnd()) throw new Error('the file does not round-trip');
let [run, changedCases, changedNames] = [0, 0, 0];
for (const c of vectors.cases.spawn) {
  const { spec, result: want } = c;
  const { civs, pools } = dataOf(spec.namesLimit);
  const input = {
    map: mapOf(vectors.maps[c.map]), civs, seed: spec.seed, playerTyp: spec.playerTyp, rywaleNaKlaster: spec.rywale,
    aktywneTypy: spec.aktywneTypy, startEpochId: spec.epoch, preferredCivIds: spec.preferred,
    cityNamesPools: spec.pools ? pools : undefined,
  };
  run++;
  let plan;
  try { plan = buildClusterSpawnPlan(input); } catch { if (!c.threw) throw new Error(`${c.map}: now throws`); continue; }
  if (c.threw) throw new Error(`${c.map}: no longer throws`);
  const slots = plan.slots.map((s) => ({
    ownerId: s.ownerId, q: s.q, r: s.r, nazwa: s.nazwaMiasta, typ: s.typ,
    sameRival: s.isSameTypeRival, playerCap: s.isPlayerCapital, clusterCap: s.isClusterCapital ?? null,
  }));
  same(`${c.map} slots`, withoutNames(slots), withoutNames(want.slots));
  same(`${c.map} start`, [P(plan.playerStartHex), plan.playerStartCityName], [want.playerStartHex, want.playerStartCityName]);
  same(`${c.map} ids`, [plan.clusterCapitalOwnerIds, plan.pendingSameTypeRivalOwnerIds, plan.pendingSameTypeRivalHexes.map(P)],
    [want.clusterCapIds, want.pendingOwnerIds, want.pendingHexes]);
  const n = slots.filter((s, i) => s.nazwa !== want.slots[i].nazwa).length;
  if (n) { changedCases++; changedNames += n; want.slots = slots; }
}
fs.writeFileSync(outFile, JSON.stringify(vectors) + text.slice(text.trimEnd().length));
log(`spawn cases run: ${run}; with changed names: ${changedCases}; changed names: ${changedNames}`);
