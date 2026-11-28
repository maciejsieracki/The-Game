'use strict';
/** Focused regression test: rejected cluster slots must not consume names. */
// MUTANT rivalIndex (+1 -> +2) w src/map/cluster-spawn.ts (licznik rywali przekazywany do
// clusterRivalCityName) — OZNACZONY JAKO RÓWNOWAŻNY (nie wykrywalny z zasady), bez nowej asercji.
// Dowód (R-WEB-TEST-HARDEN-TMPGATE-CLUSTER-Q1): runtime zawsze podaje zbiór usedNames, więc
// clusterRivalFromPool bierze pierwszą wolną pozycję wspólnej kolejki i nie czyta rivalIndex.
// Indeks wpływa tylko na tekst fallbacku „Rywal N”, który pickNextCityNameFromNames nie zwraca,
// gdy kolejka (110 pozycji, wszystkie 15 cywilizacji ma pulę) ma choć jedną niepustą nazwę.
// Pomiar: 48 przebiegów (24 ziarna × 6 cywilizacji) plan startowy + plan klastra oraz
// 192 sondy clusterRivalCityName (z pulą i bez, indeks 1–12) — 0 różnic wyjścia.
const { TMPDIR_RUN_ID } = require('./_tmp-unique.cjs');
const esbuild = require('esbuild');
const path = require('path');
const fs = require('fs');

const GRA = path.resolve(__dirname, '..');
const entry = `${require('os').tmpdir()}/cluster-plan-name-entry-q1-${TMPDIR_RUN_ID}.ts`;
const bundle = `${require('os').tmpdir()}/cluster-plan-name-bundle-q1-${TMPDIR_RUN_ID}.cjs`;
fs.writeFileSync(entry, `
export { buildClusterStartPlan } from '${GRA}/src/game/cluster-start';
export { buildClusterSpawnPlan } from '${GRA}/src/map/cluster-spawn';
export { generateMap } from '${GRA}/src/map/generator';
`, 'utf8');

esbuild.buildSync({
  entryPoints: [entry],
  bundle: true,
  platform: 'node',
  format: 'cjs',
  target: 'node18',
  loader: { '.ts': 'ts', '.json': 'json' },
  outfile: bundle,
  absWorkingDir: GRA,
  logLevel: 'silent',
});

const M = require(bundle);
const civs = require('../data/civs.json');
const pools = require('../data/city-names-pools.json');
// STARY-PIN (R-WEB-TEST-DEBT-CLUSTERPLAN-Q1): seed 202 przestal dawac odrzucony slot po df32bf05a
// (sep stolic proporcjonalny + sufit wykonalnosci -> 5). Seed 38 na obecnym generatorze daje
// odrzucone sloty u obu typow (rzymianie 1/5, inkowie 4/5), wiec test zachowuje swoj cel.
// STARY-PIN (RIVERS3B seria 2, 2026-11-28): generator rzek w trybie drzewa zmienil strumien losowy
// (rzeki + pozniejsze etapy), seed 38 na 50x50 nie daje juz odrzuconych slotow (0/5 u obu typow).
// Przeskanowano ziarna 1-400 (kontynenty 50x50): spelniaja warunek testu 172 (rzymianie 3/5,
// inkowie 1/5) i 393 (1/5, 1/5); przypiete 172 — cel testu (odrzucony slot nie zjada nazwy) bez zmian.
const seed = 172;
const map = M.generateMap(50, 50, seed, 'kontynenty');
const raw = M.buildClusterSpawnPlan({
  map,
  civs,
  seed,
  playerTyp: 'grecy',
  rywaleNaKlaster: 4,
  aktywneTypy: 5,
  cityNamesPools: pools,
});
const plan = M.buildClusterStartPlan({
  map,
  civs,
  seed,
  playerCivId: 'grecy',
  rywaleNaKlaster: 4,
  aktywneTypy: 5,
  cityNamesPools: pools,
});

let passed = 0;
let failed = 0;
function assert(condition, message) {
  if (condition) {
    passed++;
    console.log(`PASS: ${message}`);
  } else {
    failed++;
    console.error(`FAIL: ${message}`);
  }
}

for (const typ of ['rzymianie', 'inkowie']) {
  const rawSlots = raw.slots.filter(slot => slot.typ === typ);
  const liveIds = new Set(
    plan.aiStartHexes
      .filter(start => plan.aiOwnerCivMap.get(start.ownerId) === typ)
      .map(start => start.ownerId),
  );
  const rejected = rawSlots.filter(slot => !liveIds.has(slot.ownerId));
  const liveNames = plan.spawnCities
    .filter(city => liveIds.has(city.ownerId))
    .map(city => city.name);
  const expected = pools[typ].miasta_cywilizacji.slice(0, liveNames.length);
  const legacyNames = rawSlots
    .filter(slot => liveIds.has(slot.ownerId))
    .map(slot => slot.nazwaMiasta);

  assert(rejected.length > 0, `${typ}: seed ${seed} has a rejected slot`);
  assert(
    JSON.stringify(legacyNames) !== JSON.stringify(expected),
    `${typ}: regression reproducer differs before post-filter allocation`,
  );
  assert(
    JSON.stringify(liveNames) === JSON.stringify(expected),
    `${typ}: accepted slots consume common[0..] after collision filtering`,
  );
}

console.log(`\n${passed} passed, ${failed} failed`);
process.exitCode = failed ? 1 : 0;
