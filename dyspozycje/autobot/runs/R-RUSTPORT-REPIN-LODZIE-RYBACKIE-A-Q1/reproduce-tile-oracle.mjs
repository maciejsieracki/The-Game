import { execFileSync } from 'node:child_process';
import { unlinkSync, writeFileSync } from 'node:fs';
import { resolve } from 'node:path';

const repo = resolve('the-game');
const outDir = resolve('fishing-a-operator');
const pin = 'a063997827f7bed2082529a408fa369f571c8442';
function show(path) {
  return execFileSync('git', ['-C', repo, 'show', `${pin}:${path}`], { encoding: 'utf8' });
}
function extractFunction(source, name) {
  let start = source.indexOf(`export function ${name}(`);
  if (start < 0) start = source.indexOf(`function ${name}(`);
  if (start < 0) throw new Error(`Missing function ${name}`);
  const paren = source.indexOf('(', start);
  let parenDepth = 0;
  let close = -1;
  for (let i = paren; i < source.length; i++) {
    if (source[i] === '(') parenDepth++;
    if (source[i] === ')') {
      parenDepth--;
      if (parenDepth === 0) { close = i; break; }
    }
  }
  if (close < 0) throw new Error(`Unclosed parameters ${name}`);
  let open = source.indexOf('{', close + 1);
  const returnType = source.slice(close + 1, open).trim();
  if (source.slice(close + 1).trimStart().startsWith(': {')) {
    let typeDepth = 0;
    for (let i = open; i < source.length; i++) {
      if (source[i] === '{') typeDepth++;
      if (source[i] === '}') {
        typeDepth--;
        if (typeDepth === 0) { open = source.indexOf('{', i + 1); break; }
      }
    }
  }
  let depth = 0;
  for (let i = open; i < source.length; i++) {
    if (source[i] === '{') depth++;
    if (source[i] === '}') {
      depth--;
      if (depth === 0) return source.slice(start, i + 1);
    }
  }
  throw new Error(`Unclosed ${name}`);
}
function extractConstObject(source, name) {
  const start = source.indexOf(`const ${name}`);
  if (start < 0) throw new Error(`Missing const ${name}`);
  const open = source.indexOf('{', start);
  let depth = 0;
  for (let i = open; i < source.length; i++) {
    if (source[i] === '{') depth++;
    if (source[i] === '}') {
      depth--;
      if (depth === 0) return source.slice(start, i + 2).trim();
    }
  }
  throw new Error(`Unclosed const ${name}`);
}
function extractConst(source, name) {
  const start = source.indexOf(`const ${name}`);
  if (start < 0) throw new Error(`Missing const ${name}`);
  const end = source.indexOf(';', start);
  if (end < 0) throw new Error(`Unterminated const ${name}`);
  return source.slice(start, end + 1);
}

const economy = show('gra/src/game/economy.ts');
const improvements = show('gra/src/game/terrain-improvements.ts');
const flags = show('gra/src/game/econ-era-rebalance.ts');
const terrainNames = show('gra/src/map/terrain-names.ts');
const terrainJson = show('gra/data/terrain-yields.json');
const impJson = show('gra/data/terrain-improvements.json');
const flagJson = show('gra/data/econ-era-rebalance-params.json');
const tileYield = extractFunction(economy, 'tileYield');
const yieldFunctions = [
  'normalizeImprovementKey', 'improvementYieldForEra', 'applyImprovementBonus',
  'applyImprovementBonuses', 'oreYieldFromImprovements',
].map(n => extractFunction(improvements, n)).join('\n\n');
const terrainFunctions = ['terrainRowToTileYield', 'buildTerrainYields', 'terrainModifier']
  .map(n => extractFunction(economy, n)).join('\n\n');
const flagFunctions = [
  'setEraRebalanceEnabledForTest', 'isEraRebalanceEnabled', 'normalizeWzrostSurowcowZEpoka',
  'setWzrostSurowcowZEpoka', 'isEraRebalanceImprovementFlat',
].map(n => extractFunction(flags, n)).join('\n\n');
const aliases = extractConstObject(improvements, 'LEGACY_KEY_ALIASES');
const oreConstant = extractConst(improvements, 'ORE_YIELD_PER_MINE');
const params = JSON.parse(flagJson);
const terrain = JSON.parse(terrainJson);
const coast = terrain.terrain_types.find(row => row.Teren === 'Wybrzeże');
if (!coast) throw new Error('Missing real terrain-yields.json row Wybrzeże');
const enumId = 'plytkie_morze';
if (!terrainNames.includes("dataLabel: 'Wybrzeże'")) throw new Error('Terrain mapping source changed');

const prefix = `
const IMPROVEMENTS = JSON.parse(${JSON.stringify(impJson)});
const terrainYieldsData = JSON.parse(${JSON.stringify(terrainJson)});
const coast = JSON.parse(${JSON.stringify(JSON.stringify(coast))});
const ERA_REBALANCE_PARAMS = JSON.parse(${JSON.stringify(flagJson)});
const ERA_REBALANCE_ENABLED_DEFAULT = false;
let flagOverride = null;
let wzrostSurowcowZEpokaActive = false;
const ERA_SCALED_YIELD_STATS = new Set(['zywnosc','praca','handel','pieniadz']);
const TerenBazowy = { PlytkieMorze: 'plytkie_morze' };
const Nakladka = { Brak: 'brak', Las: 'las' };
const TERRAIN_NAME_TO_ENUM = { 'Wybrzeże': TerenBazowy.PlytkieMorze };
const ZERO_YIELD = { zywnosc:0, praca:0, handel:0, drewno:0, kamien:0, glina:0, ruda:0, ruda_zelaza:0 };
${aliases}
${oreConstant}
`;
const runner = `
const run = (era, keys, growthSetting) => {
  setEraRebalanceEnabledForTest(null);
  setWzrostSurowcowZEpoka(growthSetting);
  const base = tileYield({ terenBazowy: TerenBazowy.PlytkieMorze, nakladka: Nakladka.Brak, maRzeke: false, wlascicielEra: era });
  const improved = tileYield({ terenBazowy: TerenBazowy.PlytkieMorze, nakladka: Nakladka.Brak, maRzeke: false, wlascicielEra: era, ulepszeniaKeys: keys, ulepszenieKey: keys[0] });
  const channels = ['zywnosc','praca','handel','drewno','kamien','glina','ruda','ruda_zelaza'];
  const delta = Object.fromEntries(channels.map(k => [k, improved[k]-base[k]]));
  return { era, growthSetting: growthSetting === undefined ? 'missing/legacy-save' : growthSetting, flat: isEraRebalanceImprovementFlat(), base, improved, delta };
};
const cases = [];
for (const growth of [undefined, true]) for (const era of [1,2,3]) cases.push(run(era,['lodzie_rybackie'],growth));
const beforeMutation = run(2,['lodzie_rybackie'],undefined);
const original = IMPROVEMENTS.lodzie_rybackie.bonus.zywnosc;
IMPROVEMENTS.lodzie_rybackie.bonus.zywnosc = original + 1;
const afterMutation = run(2,['lodzie_rybackie'],undefined);
IMPROVEMENTS.lodzie_rybackie.bonus.zywnosc = original;
const sensitivityDelta = Object.fromEntries(Object.keys(beforeMutation.delta).map(k => [k, afterMutation.delta[k]-beforeMutation.delta[k]]));
if (cases.length !== 6 || !cases.every(x => x.delta.zywnosc === (x.growthSetting === true ? x.era + 5 : 6) && x.delta.praca === x.delta.zywnosc && x.delta.handel === x.delta.zywnosc)) throw new Error('tile oracle assertion failed');
if (beforeMutation.flat !== true || sensitivityDelta.zywnosc !== 1 || Object.entries(sensitivityDelta).some(([k,v]) => k !== 'zywnosc' && v !== 0)) throw new Error('sensitivity / legacy-save assertion failed');
console.log(JSON.stringify({pin:${JSON.stringify(pin)}, source:'exact Web tileYield and helper function bodies; actual a063 JSON inputs', fixture:{terrain:'plytkie_morze', dataLabel:'Wybrzeże', baseRow:coast}, effectiveFlag:ERA_REBALANCE_PARAMS, cases, sensitivity:{sourceFoodBonus:original, mutatedFoodBonus:original+1, outputDelta:sensitivityDelta}}, null, 2));
`;
const terrainInit = `\nconst TERRAIN_YIELDS = buildTerrainYields();\nconst RIVER_MODIFIER = terrainModifier('Rzeka');\nconst FOREST_MODIFIER = terrainModifier('Las (nakładka)');\n`;
const probe = prefix + '\n' + flagFunctions + '\n' + yieldFunctions + '\n' + terrainFunctions + terrainInit + tileYield + '\n' + runner;
const path = resolve(outDir, 'web-tile-oracle.ts');
writeFileSync(path, probe);
execFileSync(process.execPath, ['--experimental-strip-types', path], { stdio: 'inherit' });
unlinkSync(path);
