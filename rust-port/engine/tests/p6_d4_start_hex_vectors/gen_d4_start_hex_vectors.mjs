// R-CLAUDE-D4-START-HEX - player start hex vectors from the RUNNING web code (pin 07d2fbd72).
//
// Usage (temporary directory outside the repo; no build inside gra/):
//   git archive 07d2fbd72 gra/src gra/data | tar -x -C <DIR>
//   ESBUILD=<path to node_modules/esbuild> node gen_d4_start_hex_vectors.mjs <DIR>/gra/src <out.json>
//   ESBUILD=... node gen_d4_start_hex_vectors.mjs <DIR>/gra/src --sweep <seeds per setup> [size]
//
// Every case repeats the new-game path of `main.ts` (`doStartGame` -> `applyClusterStartPlan`):
// `generujSwiat(seed, size, typ, genOpts)` -> `buildClusterSpawnPlan(...)`, plus
// `findBestPlayerStartHex(map)`. No web file is patched. `mapHash` = FNV-1a over terrain, forest and
// river of all hexes (row-major), so the Rust test can prove it scores the same map.
// `--sweep` writes no vectors: it counts maps on which the web plan has no player cluster (0,0).

import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { pathToFileURL } from 'node:url';

const PIN = '07d2fbd72f758705f8e1d59cc4968027ffbafe75';
const MEDIUM = { resources: 'medium', rivers: 'medium', desert: 'medium', forest: 'medium', relief: 'medium' };
const T_CODE = {
  morze: 'S', plytkie_morze: 's', laka: 'L', rownina: 'R', pustynia: 'P', wzgorza: 'W', gory: 'G', polarny: 'X',
};

// Known limit: on some seeds the port generator returns a slightly different map (a few hexes of
// relief), e.g. Malenki/wyspy/555001/40%/relief high and Standardowy/wyspy/1/20%. That is a map
// difference, not a start hex one, so the cases below use seeds whose maps are identical.
// size, world type, seed, land %, player civ, epoch; optional: density, player-picked AI civs,
// city states per cluster.
const CASES = [
  ['Malenki', 'kontynenty', 1234, 30, 'grecy', 'kamien', { relief: 'low' }],
  ['Malenki', 'pangea', 987654, 50, 'rzymianie', 'zelazo', { relief: 'high' }],
  ['Malenki', 'wyspy', 42, 20, 'grecy', 'braz'],
  ['Malenki', 'ziemia', 77, 30, 'egipt', 'kamien'],
  ['Malenki', 'wyspy', 555001, 40, 'egipt', 'zelazo', { rivers: 'high', desert: 'low' }],
  ['Mały', 'kontynenty', 31337, 40, 'egipt', 'zelazo', { desert: 'high', forest: 'low' }],
  ['Mały', 'pangea', 2024, 30, 'grecy', 'kamien'],
  ['Mały', 'wyspy', 808, 30, 'rzymianie', 'zelazo'],
  ['Mały', 'ziemia', 4242, 30, 'grecy', 'braz', {}, ['hetyci', 'asyria', 'celtowie']],
  ['Standardowy', 'kontynenty', 1234, 30, 'grecy', 'kamien'],
  // City states off: the web has no player cluster here and returns the (0,0) placeholder.
  ['Standardowy', 'wyspy', 7920, 20, 'grecy', 'kamien', {}, [], 0],
];

const [, , srcDir, outArg, sweepArg, sweepSize = 'Malenki'] = process.argv;
if (!srcDir || !outArg) {
  console.error('usage: ESBUILD=<esbuild module dir> node gen_d4_start_hex_vectors.mjs <gra/src> <out.json|--sweep N>');
  process.exit(2);
}

const esbuild = await import(pathToFileURL(path.join(process.env.ESBUILD ?? 'esbuild', 'lib', 'main.js')).href);
const outFile = path.join(fs.mkdtempSync(path.join(os.tmpdir(), 'd4sh-')), 'web.mjs');
await esbuild.build({
  stdin: {
    contents: [
      "export { generujSwiat, rozmiarFromMenuLabel, findBestPlayerStartHex, scoreCityStartHex } from './map/generator.ts';",
      "export { defaultCivTypesFromMapLabel, defaultMiastaPanstwaFromMapLabel } from './map/newGameMapDefaults.ts';",
      "export { buildClusterSpawnPlan } from './map/cluster-spawn.ts';",
    ].join('\n'),
    resolveDir: srcDir,
    loader: 'ts',
  },
  bundle: true, format: 'esm', platform: 'node', outfile: outFile, logLevel: 'error',
});
const web = await import(pathToFileURL(outFile).href);
const readData = (f) => JSON.parse(fs.readFileSync(path.join(srcDir, '..', 'data', f), 'utf8'));
const civs = readData('civs.json');
const pools = readData('city-names-pools.json');
for (const k of ['info', 'warn']) console[k] = () => {};

function mapHash(map) {
  let h = 0x811c9dc5;
  const feed = (ch) => { h = Math.imul(h ^ ch.charCodeAt(0), 0x01000193) >>> 0; };
  for (let r = 0; r < map.wysokoscR; r++) {
    for (let q = 0; q < map.szerokoscQ; q++) {
      const x = map.hexes[`${q},${r}`];
      feed(T_CODE[x.terenBazowy]);
      feed(x.nakladka === 'las' ? 'F' : '.');
      feed(x.rzeka?.obecna ? '1' : '0');
    }
  }
  return h;
}

function setup([size, typ, seed, land, civ, epoch, density = {}, preferred = [], cityStatesArg]) {
  const civTypes = web.defaultCivTypesFromMapLabel(size, epoch, civs.cywilizacje);
  const cityStates = cityStatesArg ?? web.defaultMiastaPanstwaFromMapLabel(size);
  return {
    size, typ, seed, civ, epoch, civTypes, cityStates, preferred,
    density: { ...MEDIUM, ...density }, landFraction: land / 100, difficulty: 'normal',
  };
}

const generate = (s) => web.generujSwiat(s.seed, web.rozmiarFromMenuLabel(s.size), s.typ, {
  worldDensity: s.density,
  mapSizeMenuLabel: s.size,
  landFraction: s.landFraction,
  difficulty: s.difficulty,
  civTypesCount: s.civTypes,
  cityStatesCount: s.cityStates,
  villageRewardsEnabled: true,
});
const spawnPlan = (s, map) => web.buildClusterSpawnPlan({
  map, civs, seed: s.seed, playerTyp: s.civ, rywaleNaKlaster: s.cityStates,
  aktywneTypy: s.civTypes, startEpochId: s.epoch, cityNamesPools: pools, preferredCivIds: s.preferred,
});
const playerClusterMissing = (plan) => !(plan.placement.klastry[plan.placement.playerTypIndex]?.miasta.length > 0);
const pair = (h) => (h ? [h.q, h.r] : null);

if (outArg === '--sweep') {
  const per = Number(sweepArg ?? 25);
  let maps = 0;
  for (const typ of ['wyspy', 'kontynenty', 'pangea', 'ziemia']) {
    for (const [land, relief] of [[20, 'medium'], [20, 'high'], [30, 'medium']]) {
      const found = { missing: [], threw: [], noBest: [] };
      for (let i = 0; i < per; i++) {
        const s = setup([sweepSize, typ, 1 + i * 7919, land, 'grecy', 'kamien', { relief }]);
        const map = generate(s);
        maps++;
        // City states can be switched off in the wizard (0): then nothing refills an empty player cluster.
        for (const cityStates of [s.cityStates, 0]) {
          const tag = `${s.size}/${typ}/${s.seed}/${land}%/${relief}/cs${cityStates}`;
          try {
            const plan = spawnPlan({ ...s, cityStates }, map);
            console.log(`  ${tag}: plan=${pair(plan.playerStartHex)} clusters=${plan.placement.klastry.length}`);
            if (!playerClusterMissing(plan)) continue;
            found.missing.push(tag);
            if (!web.findBestPlayerStartHex(map)) found.noBest.push(tag);
          } catch (e) {
            found.threw.push(`${tag}: ${e.message}`);
          }
        }
      }
      console.log(`${typ} ${land}% relief=${relief}: ${JSON.stringify(found)}`);
    }
  }
  console.log(`maps: ${maps}`);
  process.exit(0);
}

const cases = CASES.map((row) => {
  const s = setup(row);
  const map = generate(s);
  const t0 = Date.now();
  const best = web.findBestPlayerStartHex(map);
  const bestMs = Date.now() - t0;
  const plan = spawnPlan(s, map);
  const cluster = plan.placement.klastry[plan.placement.playerTypIndex];
  const capital = cluster?.miasta.find((m) => m.isCapital) ?? cluster?.miasta[0];
  console.log(`${s.size}/${s.typ}/${s.seed} ${map.szerokoscQ}x${map.wysokoscR}: best=${pair(best)} plan=${pair(plan.playerStartHex)} bestMs=${bestMs}`);
  return {
    ...s, width: map.szerokoscQ, height: map.wysokoscR, mapHash: mapHash(map),
    best: pair(best), bestScore: best ? web.scoreCityStartHex(map, best.q, best.r) : null,
    playerClusterMissing: playerClusterMissing(plan),
    clusterCapital: pair(capital), planStart: pair(plan.playerStartHex),
    slots: plan.slots.map((x) => [x.ownerId, x.q, x.r, x.typ]),
  };
});
const lines = cases.map((c) => JSON.stringify(c)).join(',\n');
fs.writeFileSync(outArg, `{"pin":"${PIN}","cases":[\n${lines}\n]}\n`);
console.log(`ok: ${cases.length} cases -> ${outArg}`);
