'use strict';
/**
 * seed-world-node.cjs -- R-WEB-SAVELOAD-SEED1-WORLD-NONDETERMINISM-DIAG-Q1 (runda 3).
 * Pomiar W NODE (bez przegladarki): czy generujSwiat + buildClusterStartPlan daja ten sam plan
 * (ownerId -> civ, pozycje) przy wielokrotnym wywolaniu z tym samym seedem.
 * Uzycie: node tools/seed-world-node.cjs [seed] [nMap] [nPlan]
 * Parametry jak seed-world-probe.cjs (Standardowy, kontynenty, rivers=Duzo, civTypesCount=14, epoka braz).
 */
const esbuild = require('esbuild');
const path = require('path');
const fs = require('fs');
const crypto = require('crypto');
const GRA = path.resolve(__dirname, '..');
const entry = path.join(__dirname, '.seed-world-node-entry.ts');
const bundle = path.join(__dirname, '.seed-world-node-bundle.cjs');
fs.writeFileSync(entry, `
export { buildClusterStartPlan } from '../src/game/cluster-start';
export { generujSwiat, rozmiarFromMenuLabel } from '../src/map/generator';
export { worldGenerationPresetFromLabels, aktywneTypyFromMapLabel, DEFAULT_WORLD_DENSITY } from '../src/map/newGameMapDefaults';
`, 'utf8');
esbuild.buildSync({ entryPoints: [entry], bundle: true, platform: 'node', format: 'cjs', target: 'node18',
  loader: { '.ts': 'ts', '.json': 'json' }, outfile: bundle, absWorkingDir: GRA, logLevel: 'silent' });
const M = require(bundle);
const civs = require('../data/civs.json');
const cityNamesPools = require('../data/city-names-pools.json');
const SEED = Number(process.argv[2] || 1);
const N_MAP = Number(process.argv[3] || 3);
const N_PLAN = Number(process.argv[4] || 12);
const md5 = (s) => crypto.createHash('md5').update(s).digest('hex');
const wd = process.env.DENSITY === 'labels' ? M.worldGenerationPresetFromLabels({ resources: 'Normalnie', rivers: 'Dużo', desert: 'Normalnie', forest: 'Normalnie', relief: 'Normalnie' }) : { ...M.DEFAULT_WORLD_DENSITY };
const genOpts = { worldDensity: wd, mapSizeMenuLabel: 'Standardowy', landFraction: 0.30, difficulty: 'hard', civTypesCount: 14, cityStatesCount: 2, villageRewardsEnabled: true };
function mapHash(map) {
  const keys = Object.keys(map.hexes).sort();
  return md5(keys.map((k) => k + ':' + JSON.stringify(map.hexes[k])).join('|'));
}
// Ten sam FNV-1a co hak __seedDiag w main.ts (porownanie z diag przegladarki: perField / riverPathsHash).
function fnv(strs) {
  let h = 0x811c9dc5;
  for (const s of strs) for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 0x01000193) >>> 0; }
  return h >>> 0;
}
function browserHashes(map) {
  const keys = Object.keys(map.hexes).sort();
  const perField = {};
  for (const f of ['terenBazowy', 'nakladka', 'ulepszenie', 'wioska', 'rzeka']) {
    perField[f] = fnv(keys.map((k) => k + ':' + JSON.stringify(map.hexes[k][f])));
  }
  return { perField, nRiverPaths: map.riverPaths ? map.riverPaths.length : -1, riverPathsHash: fnv(['rp:' + JSON.stringify(map.riverPaths)]) };
}
function planSig(plan) {
  return {
    player: plan.playerStartHex,
    aiOwnerCivMap: [...plan.aiOwnerCivMap.entries()],
    spawnCities: plan.spawnCities,
  };
}
function plan(map) {
  return M.buildClusterStartPlan({ map, civs, seed: SEED, playerCivId: 'rzymianie', rywaleNaKlaster: 2, aktywneTypy: 14, startEpochId: 'braz', cityNamesPools, preferredCivIds: [] });
}
const t0 = Date.now();
const out = { seed: SEED, maps: [], plans: [] };
let map0 = null;
for (let i = 0; i < N_MAP; i++) {
  const map = M.generujSwiat(SEED, M.rozmiarFromMenuLabel('Standardowy'), 'kontynenty', genOpts);
  if (!map0) map0 = map;
  const p = plan(map);
  out.maps.push({ i, mapMd5: mapHash(map), planMd5: md5(JSON.stringify(planSig(p))) });
  out.maps[i].browserHashes = browserHashes(map);
  console.log('map', i, out.maps[i].mapMd5, out.maps[i].planMd5, ((Date.now() - t0) / 1000).toFixed(1) + 's', JSON.stringify(out.maps[i].browserHashes));
}
for (let i = 0; i < N_PLAN; i++) out.plans.push({ i, planMd5: md5(JSON.stringify(planSig(plan(map0)))) });
console.log('plans on same map:', JSON.stringify(out.plans.map((p) => p.planMd5.slice(0, 8))));
console.log(JSON.stringify(out));
if (process.env.SHOW_PLAN === '1') {
  const p = plan(map0);
  console.log('PLAYER', JSON.stringify(p.playerStartHex));
  for (const c of p.spawnCities) console.log('SPAWN', c.ownerId, p.aiOwnerCivMap.get(c.ownerId), c.q, c.r);
}
