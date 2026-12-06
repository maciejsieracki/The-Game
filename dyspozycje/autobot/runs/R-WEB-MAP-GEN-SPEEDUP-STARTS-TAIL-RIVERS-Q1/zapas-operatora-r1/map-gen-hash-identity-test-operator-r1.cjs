'use strict';
/**
 * map-gen-hash-identity-test.cjs -- R-WEB-MAP-GEN-SPEEDUP-STARTS-TAIL-RIVERS-Q1.
 * Regresja tozsamosci wyniku generatora mapy: dla zestawu konfiguracji generuje mape
 * (generujSwiat) i liczy skrot MD5 pelnego wyniku (hexes + riverPaths + pozostale pola
 * poza mapGenTimings). Tryby:
 *   node tools/map-gen-hash-identity-test.cjs            -> porownaj z referencja (exit 1 przy roznicy)
 *   node tools/map-gen-hash-identity-test.cjs --write    -> zapisz skroty referencyjne
 * Opcjonalnie: MAP_GEN_HASH_ONLY=<indeks,indeks,...> zawęża listę konfiguracji.
 * Czas CPU (process.cpuUsage) jest drukowany per konfiguracja; nie wplywa na skrot.
 */
const esbuild = require('esbuild');
const path = require('path');
const fs = require('fs');
const crypto = require('crypto');

const GRA = path.resolve(__dirname, '..');
const ENTRY = path.join(__dirname, '.map-gen-hash-identity-entry.ts');
const BUNDLE = path.join(__dirname, '.map-gen-hash-identity-bundle.cjs');
const REF_FILE = path.join(__dirname, 'map-gen-hash-identity-ref.json');

fs.writeFileSync(
  ENTRY,
  `export { generujSwiat, rozmiarFromMenuLabel } from '../src/map/generator';
export { worldGenerationPresetFromLabels } from '../src/map/newGameMapDefaults';
`,
  'utf8',
);
esbuild.buildSync({
  entryPoints: [ENTRY],
  bundle: true,
  platform: 'node',
  format: 'cjs',
  target: 'node18',
  loader: { '.ts': 'ts', '.json': 'json' },
  outfile: BUNDLE,
  absWorkingDir: GRA,
  logLevel: 'silent',
});
const M = require(BUNDLE);

/** Konfiguracje: typ swiata x rozmiar x rzeki (x pustynia) x ziarno. */
const SEEDS = [42, 7];
const BASE = [
  { typ: 'pangea', size: 'Mały', rivers: 'Normalnie', desert: 'Normalnie' },
  { typ: 'pangea', size: 'Mały', rivers: 'Dużo', desert: 'Normalnie' },
  { typ: 'pangea', size: 'Standardowy', rivers: 'Normalnie', desert: 'Normalnie' },
  { typ: 'pangea', size: 'Standardowy', rivers: 'Dużo', desert: 'Normalnie' },
  { typ: 'kontynenty', size: 'Mały', rivers: 'Normalnie', desert: 'Normalnie' },
  { typ: 'kontynenty', size: 'Mały', rivers: 'Dużo', desert: 'Normalnie' },
  { typ: 'kontynenty', size: 'Standardowy', rivers: 'Normalnie', desert: 'Normalnie' },
  { typ: 'kontynenty', size: 'Standardowy', rivers: 'Dużo', desert: 'Normalnie' },
  { typ: 'ziemia', size: 'Mały', rivers: 'Normalnie', desert: 'Normalnie' },
  { typ: 'ziemia', size: 'Mały', rivers: 'Dużo', desert: 'Normalnie' },
  { typ: 'ziemia', size: 'Standardowy', rivers: 'Normalnie', desert: 'Normalnie' },
  { typ: 'ziemia', size: 'Standardowy', rivers: 'Dużo', desert: 'Normalnie' },
  { typ: 'pangea', size: 'Standardowy', rivers: 'Dużo', desert: 'Dużo' },
];
// Pelna macierz: kazda konfiguracja z BASE dla kazdego ziarna (13 x 2 = 26 przebiegow).
const CONFIGS = [];
for (const seed of SEEDS) for (const c of BASE) CONFIGS.push({ ...c, seed });

const onlyEnv = process.env.MAP_GEN_HASH_ONLY;
const only = onlyEnv ? new Set(onlyEnv.split(',').map(Number)) : null;

function stable(v) {
  if (Array.isArray(v)) return '[' + v.map(stable).join(',') + ']';
  if (v && typeof v === 'object') {
    return '{' + Object.keys(v).sort().map((k) => JSON.stringify(k) + ':' + stable(v[k])).join(',') + '}';
  }
  return JSON.stringify(v === undefined ? null : v);
}

function mapHash(map) {
  const h = crypto.createHash('md5');
  const hexKeys = Object.keys(map.hexes).sort();
  h.update('hexes:');
  for (const k of hexKeys) h.update(k + '=' + stable(map.hexes[k]) + '|');
  h.update('riverPaths:' + stable(map.riverPaths ?? null));
  for (const k of Object.keys(map).sort()) {
    if (k === 'hexes' || k === 'riverPaths' || k === 'mapGenTimings') continue;
    h.update('|' + k + ':' + stable(map[k]));
  }
  return h.digest('hex');
}

function label(c) {
  return `${c.typ}/${c.size}/rzeki=${c.rivers}/pustynia=${c.desert}/seed=${c.seed}`;
}

function runOne(c) {
  const wd = M.worldGenerationPresetFromLabels({
    resources: 'Normalnie',
    rivers: c.rivers,
    desert: c.desert,
    forest: 'Normalnie',
    relief: 'Normalnie',
  });
  const opts = {
    worldDensity: wd,
    mapSizeMenuLabel: c.size,
    landFraction: 0.30,
    difficulty: 'hard',
    civTypesCount: 14,
    cityStatesCount: 2,
    villageRewardsEnabled: true,
  };
  const cpu0 = process.cpuUsage();
  const map = M.generujSwiat(c.seed, M.rozmiarFromMenuLabel(c.size), c.typ, opts);
  const cpu = process.cpuUsage(cpu0);
  return { hash: mapHash(map), cpuS: (cpu.user + cpu.system) / 1e6 };
}

const write = process.argv.includes('--write');
const ref = !write && fs.existsSync(REF_FILE) ? JSON.parse(fs.readFileSync(REF_FILE, 'utf8')) : null;
const results = {};
let failures = 0;
CONFIGS.forEach((c, i) => {
  if (only && !only.has(i)) return;
  const id = label(c);
  const r = runOne(c);
  results[id] = r.hash;
  const refHash = ref ? ref.hashes[id] : undefined;
  let status = 'REF-BRAK';
  if (refHash !== undefined) {
    status = refHash === r.hash ? 'OK' : 'ROZNICA';
    if (status === 'ROZNICA') failures++;
  }
  console.log(`[${i}] ${id} md5=${r.hash} cpu=${r.cpuS.toFixed(1)}s ${status}`);
});

if (write) {
  fs.writeFileSync(REF_FILE, JSON.stringify({ note: 'skroty referencyjne map-gen (baza 0d3b4cdf0)', hashes: results }, null, 2) + '\n', 'utf8');
  console.log('zapisano referencje:', REF_FILE);
} else if (!ref) {
  console.log('BRAK PLIKU REFERENCJI (uruchom z --write)');
  failures++;
}
console.log(failures === 0 ? 'WYNIK: ZGODNY' : `WYNIK: ROZNICE=${failures}`);
process.exit(failures === 0 ? 0 : 1);
