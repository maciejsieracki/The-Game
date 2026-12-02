import { execFileSync, spawnSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { stripTypeScriptTypes } from 'node:module';
import vm from 'node:vm';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const repo = process.argv[2] ?? '/workspace/scratch/62ccd77a6698/The-Game';
const mutant = process.argv.includes('--mutant');
const web = '07d2fbd72f758705f8e1d59cc4968027ffbafe75';
const files = {
  gold: 'gra/src/game/zloto-access.ts',
  improvement: 'gra/src/game/terrain-improvements.ts',
  main: 'gra/src/main.ts',
  territory: 'gra/src/map/territory.ts',
  okolica: 'gra/src/game/okolica.ts',
  params: 'gra/data/miasto-params.json',
  improvementData: 'gra/data/terrain-improvements.json',
  cache: 'gra/src/game/trade-routes.ts',
};
function show(file) { return execFileSync('git', ['-C', repo, 'show', `${web}:${file}`], { encoding: 'utf8', maxBuffer: 64 * 1024 * 1024 }); }
function blob(file) { return execFileSync('git', ['-C', repo, 'rev-parse', `${web}:${file}`], { encoding: 'utf8' }).trim(); }
function takeFunction(source, name) {
  const patterns = [`export function ${name}`, `function ${name}`];
  let start = -1;
  for (const p of patterns) { start = source.indexOf(p); if (start >= 0) break; }
  assert.notEqual(start, -1, `missing function ${name}`);
  const bodyStart = source.indexOf('{', start);
  assert.notEqual(bodyStart, -1, `missing body ${name}`);
  let depth = 0, quote = '', lineComment = false, blockComment = false, escape = false;
  for (let i = bodyStart; i < source.length; i++) {
    const c = source[i], n = source[i + 1];
    if (lineComment) { if (c === '\n') lineComment = false; continue; }
    if (blockComment) { if (c === '*' && n === '/') { blockComment = false; i++; } continue; }
    if (quote) { if (escape) { escape = false; continue; } if (c === '\\') { escape = true; continue; } if (c === quote) quote = ''; continue; }
    if (c === '/' && n === '/') { lineComment = true; i++; continue; }
    if (c === '/' && n === '*') { blockComment = true; i++; continue; }
    if (c === '"' || c === "'" || c === '`') { quote = c; continue; }
    if (c === '{') depth++;
    if (c === '}' && --depth === 0) return source.slice(start, i + 1).replace(/^export\s+/, '');
  }
  throw new Error(`unclosed function ${name}`);
}
function takeConstObject(source, name) {
  const start = source.indexOf(`const ${name}`);
  assert.notEqual(start, -1, `missing const ${name}`);
  const eq = source.indexOf('=', start);
  const brace = source.indexOf('{', eq);
  let depth = 0, quote = '', escape = false;
  for (let i = brace; i < source.length; i++) {
    const c = source[i];
    if (quote) { if (escape) escape = false; else if (c === '\\') escape = true; else if (c === quote) quote = ''; continue; }
    if (c === '"' || c === "'" || c === '`') { quote = c; continue; }
    if (c === '{') depth++;
    if (c === '}' && --depth === 0) return source.slice(start, i + 1).replace(/:\s*Readonly<Record<string, string>>/, '');
  }
  throw new Error(`unclosed object ${name}`);
}
function compileFunctions(code, apiNames, context = {}) {
  const ctx = vm.createContext(context);
  vm.runInContext(`${stripTypeScriptTypes(code, { mode: 'strip' })}\nglobalThis.api={${apiNames.join(',')}};`, ctx);
  return ctx.api;
}
const goldSrc = show(files.gold);
const impSrc = show(files.improvement);
const mainSrc = show(files.main);
const territorySrc = show(files.territory);
const okolicaSrc = show(files.okolica);
const cacheSrc = show(files.cache);
const params = JSON.parse(show(files.params));
const improvements = JSON.parse(show(files.improvementData));
const rangeMin = params.zasieg_okolicy_baza.wartosc;
const rangeCap = params.zasieg_okolicy_max.wartosc;

const impFns = [takeConstObject(impSrc, 'LEGACY_KEY_ALIASES'), takeFunction(impSrc, 'normalizeImprovementKey'), takeFunction(goldSrc, 'improvementKeysOnPlaced'), takeFunction(goldSrc, 'countKopalnieZlota'), takeFunction(goldSrc, 'empireHasKopalniaZlota')].join('\n');
const goldApi = compileFunctions(impFns, ['normalizeImprovementKey','countKopalnieZlota','empireHasKopalniaZlota'], { IMPROVEMENTS: improvements, KOPALNIA_ZLOTA_KEY: 'kopalnia_zlota' });
const territoryFns = [takeFunction(territorySrc, 'axialDistance'), takeFunction(okolicaSrc, 'cityRangeForPopulation'), takeFunction(territorySrc, 'cityTerritoryRadius'), takeFunction(territorySrc, 'territoryOwnerAt')].join('\n');
const territoryApi = compileFunctions(territoryFns, ['axialDistance','cityRangeForPopulation','cityTerritoryRadius','territoryOwnerAt'], { CITY_RANGE_MIN: rangeMin, CITY_RANGE_CAP: rangeCap });
const cacheFns = [takeFunction(cacheSrc, 'sameTerritoryNodes'), takeFunction(cacheSrc, 'createOwnerImprovementsCache')].join('\n');
const cacheApi = compileFunctions(cacheFns, ['createOwnerImprovementsCache']);
const buildNodesSrc = takeFunction(mainSrc, 'buildAllTerritoryNodes');
const placedForOwnerSrc = takeFunction(mainSrc, 'placedImprovementsForOwner');
const accessSrc = takeFunction(mainSrc, 'ownerHasNativeResourceAccess');
const cleanCities = [
  { id: 'A', q: 0, r: 0, population: 5.99, ownerId: 0 },
  { id: 'B', q: 12, r: 0, population: 6, ownerId: 1 },
];
const cities = cleanCities;
const fortNodes = [];
const buildAllTerritoryNodes = new Function('cities','fortNodes', `${stripTypeScriptTypes(buildNodesSrc, { mode: 'strip' })}; return buildAllTerritoryNodes;`)(cities, fortNodes);
const makeSource = () => {
  const map = new Map([['6,0', 'kopalnia_zlota'], ['12,0', 'kopalnia_zlota']]);
  Object.defineProperty(map, 'version', { value: 1 });
  return map;
};
const source = makeSource();
const inputCities = cities.map(c => ({ ...c }));
const ownerCache = cacheApi.createOwnerImprovementsCache(territoryApi.territoryOwnerAt);
const placedImprovementsOwnerCache = ownerCache;
const placedImprovements = source;
const placedImprovementsForOwner = new Function('ownerId','placedImprovementsOwnerCache','placedImprovements','buildAllTerritoryNodes', `${stripTypeScriptTypes(placedForOwnerSrc, { mode: 'strip' })}; return placedImprovementsForOwner;`)(0, ownerCache, source, buildAllTerritoryNodes);
const ownerHasNativeResourceAccess = new Function('placedImprovementsForOwner','empireHasKopalniaZlota', `${stripTypeScriptTypes(accessSrc, { mode: 'strip' })}; return ownerHasNativeResourceAccess;`)(mutant ? () => source : placedImprovementsForOwner, goldApi.empireHasKopalniaZlota);
const at599 = ownerHasNativeResourceAccess(0, 'zloto');
const nodes599 = buildAllTerritoryNodes();
const ownerAtMine599 = territoryApi.territoryOwnerAt(6, 0, nodes599);
assert.equal(territoryApi.cityRangeForPopulation(5.99), rangeMin);
assert.equal(ownerAtMine599, 1, 'at population 5.99 rival city owns mine at q=6');
assert.equal(at599, mutant ? true : false, 'native gold access at 5.99 must follow territory owner filter');

cities[0].population = 6;
ownerCache.get(0, source, buildAllTerritoryNodes());
const nodes6 = buildAllTerritoryNodes();
const ownerAtMine6 = territoryApi.territoryOwnerAt(6, 0, nodes6);
const at6 = ownerHasNativeResourceAccess(0, 'zloto');
assert.equal(territoryApi.cityRangeForPopulation(6), 6);
assert.equal(ownerAtMine6, 0, 'at population 6, equally close cities resolve to first city');
assert.equal(at6, true, 'native gold access at 6 must include own mine');

const direct = {
  positive: goldApi.empireHasKopalniaZlota(new Map([['x','kopalnia_zlota']])),
  negative: goldApi.empireHasKopalniaZlota(new Map([['x','kamieniolom']])),
};
assert.deepEqual(direct, { positive: true, negative: false });
const result = {
  webPin: web,
  inputs: { rangeMin, rangeCap, cities: inputCities, placed: [['6,0','kopalnia_zlota'],['12,0','kopalnia_zlota']], queriedOwner: 0, key: 'zloto' },
  measured: { atPopulation599: { range: territoryApi.cityRangeForPopulation(5.99), ownerAtMine: ownerAtMine599, nativeGoldAccess: at599 }, atPopulation6: { range: territoryApi.cityRangeForPopulation(6), ownerAtMine: ownerAtMine6, nativeGoldAccess: at6 }, directGoldPositiveNegative: direct },
  mutant: { expected: 'skip owner-territory filter; 5.99 incorrectly sees rival mine; expected non-zero exit' },
  sourceBlobs: Object.fromEntries(Object.entries(files).map(([k,v])=>[k,blob(v)])),
  sourceSha256: Object.fromEntries(Object.entries(files).map(([k,v])=>[k,createHash('sha256').update(show(v)).digest('hex')])),
};
if (mutant) {
  assert.equal(at599, false, 'D310-V6-MUTANT-OWNER-FILTER: rival mine must not grant owner 0 gold');
} else {
  const outDir = path.dirname(fileURLToPath(import.meta.url));
  const child = spawnSync(process.execPath, [fileURLToPath(import.meta.url), repo, '--mutant'], { encoding: 'utf8' });
  result.mutant.actualExit = child.status;
  result.mutant.stderr = child.stderr.trim().slice(-700);
  assert.notEqual(child.status, 0, 'mutant must exit non-zero');
  const jsonPath = path.join(outDir, 'gold-territory-vectors.json');
  fs.writeFileSync(jsonPath, JSON.stringify(result, null, 2) + '\n');
  process.stdout.write(JSON.stringify(result, null, 2) + '\n');
}
