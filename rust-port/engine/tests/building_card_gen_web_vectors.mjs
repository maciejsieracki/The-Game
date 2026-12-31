// R-CLAUDE-R3D-D3-KARTA-BUDYNKU-DTO-20261231: generator of building card vectors from the WEB code (pin 07d2fbd72).
//
// Functions executed from the web code (source only via `git show <pin>:<path>`, TypeScript transpilation):
// * `buildingEffectAtLevel`, `itemCost`, `buildingWorkCost` z `gra/src/game/production.ts`;
// * `buildingStockCost`, `stockResourceLabel` z `gra/src/game/building-stock-cost.ts`;
// * `buildingUpkeep`, `buildingResourceUpkeep`, `readBuildingResourceUpkeepRatio` z `gra/src/game/economy-upkeep.ts`;
// * `buildingHappinessAtLevel`, `buildingGivesHappiness` z `gra/src/game/economy.ts`;
// * `mnoznikRoleForBuildingId`, `cumulativeMnoznikForBuildingId` z `gra/src/game/unit-building-bonuses.ts`;
// * `buildingStructuralDefenseBonusLine` z `gra/src/game/building-upgrades.ts`;
// * `civMatrixBonusyForCivKey` z `gra/src/game/civ-bonuses.ts` (civBonusy karty, `civBonusyForOwnerId` w main.ts).
// Calls are 1:1 with `gra/src/ui/entityCards/buildingAdapter.ts` at the pin (same arguments, same order).
// Modules `game/**`, `data/**`, `types/**` are loaded from the web code; the rest (UI, main) are stubs.
//
// Run (from any directory; pin defaults to 07d2fbd72):
//   node rust-port/engine/tests/building_card_gen_web_vectors.mjs [--pin <sha>] > building_card_web_vectors.json
// Output: JSON on stdout. The table in building_card_web_vectors.json is read by the Rust tests
// (`building_card_web_vectors.rs`).

import { createRequire } from 'node:module';
import { execFileSync } from 'node:child_process';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const here = path.dirname(fileURLToPath(import.meta.url));
const repo = path.resolve(here, '..', '..', '..');
const frontend = path.join(repo, 'src-tauri', 'frontend-v2');
const require = createRequire(import.meta.url);

const pinFlag = process.argv.indexOf('--pin');
const PIN = pinFlag >= 0 ? process.argv[pinFlag + 1] : '07d2fbd72';
const ts = require(process.env.TYPESCRIPT_MODULE ?? path.join(frontend, 'node_modules', 'typescript'));

function show(rel) {
  return execFileSync('git', ['-C', repo, 'show', `${PIN}:${rel}`], { maxBuffer: 1 << 28, stdio: ['ignore', 'pipe', 'ignore'] }).toString('utf8');
}

function exists(rel) {
  try {
    show(rel);
    return true;
  } catch {
    return false;
  }
}

// Module stub: every name is a no-op (used only by UI paths that the vectors do not execute).
function stubModule() {
  const noop = () => undefined;
  return new Proxy({}, { get: (_t, prop) => (prop === '__esModule' ? true : noop) });
}

// Scope of the real web code: game logic and data. The UI and `main.ts` stay stubs.
function isReal(rel) {
  return rel.startsWith('gra/src/game/') || rel.startsWith('gra/src/data/') || rel.startsWith('gra/src/types/');
}

const cache = new Map();

function resolveRel(fromRel, spec) {
  const base = path.posix.normalize(path.posix.join(path.posix.dirname(fromRel), spec));
  for (const cand of [base, `${base}.ts`, `${base}/index.ts`]) {
    if (exists(cand)) return cand;
  }
  return null;
}

function loadRel(rel) {
  if (cache.has(rel)) return cache.get(rel).exports;
  const mod = { exports: {} };
  cache.set(rel, mod);
  const js = ts.transpileModule(show(rel), {
    compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2020, resolveJsonModule: true },
  }).outputText;
  const req = (spec) => {
    if (spec.endsWith('.json')) return { __esModule: true, default: JSON.parse(show(path.posix.normalize(path.posix.join(path.posix.dirname(rel), spec)))) };
    if (spec.startsWith('.')) {
      const target = resolveRel(rel, spec);
      if (target && isReal(target)) return loadRel(target);
    }
    return stubModule();
  };
  new Function('require', 'module', 'exports', js)(req, mod, mod.exports);
  return mod.exports;
}

const production = loadRel('gra/src/game/production.ts');
const stockCostMod = loadRel('gra/src/game/building-stock-cost.ts');
const upkeepMod = loadRel('gra/src/game/economy-upkeep.ts');
const economyMod = loadRel('gra/src/game/economy.ts');
const civBonusMod = loadRel('gra/src/game/civ-bonuses.ts');
const bonusMod = loadRel('gra/src/game/unit-building-bonuses.ts');
const upgradesMod = loadRel('gra/src/game/building-upgrades.ts');

const ALL_BUILDINGS = JSON.parse(show('gra/data/buildings.json'));
const econParams = JSON.parse(show('gra/data/econ-params.json'));

// Building data as the `BuildingDef` input (like `buildingsData as BuildingDef[]` in the adapter).
const byId = new Map(ALL_BUILDINGS.map(b => [b.id, b]));

// Selected buildings, varied (yields, scale, happiness, multiplier, defence, resources, resource upkeep, era).
const BUILDING_IDS = [
  'koszary', 'mury', 'mury_kamienne', 'fort', 'baszta', 'palisada',
  'targowisko', 'trybunal', 'spichlerz_ii', 'port', 'akwedukt', 'stela',
  'garncarnia', 'swiatynia', 'mennica', 'kuznia_zelaza', 'stolarnia',
];
const PACES = ['niski', 'normalny', 'wysoki'];
const DIFFICULTIES = ['easy', 'normal', 'hard'];
// Civilization keys for the card's civBonusy (web `civBonusyForOwnerId` = matrix bonuses + F-04 cost markers).
// 'rzymianie' has a building-cost premium (prod_koszt_budynku_proc 0.2); 'zulusi' has bonuses that do not touch the
// building cost (unit cost and recruitment only); 'grecy' has no matrix premium. null = no civ (neutral, `[]`).
const CIV_KEYS = ['rzymianie', 'zulusi', 'grecy'];

// Reproduces the expressions of the `buildingAdapter.ts` adapter (pin) for one card.
function cardValues(id, displayLevel, hasCity, buildCostPace, difficulty, ownerId, civKey) {
  const building = byId.get(id);
  if (!building) throw new Error(`unknown building ${id}`);
  const yieldKeys = ['praca', 'pieniadz', 'zywnosc', 'nauka', 'kultura', 'zadowolenie', 'obrona'];
  const maks = building.maksPoziom;
  const yieldAtDisplayLevel = {};
  const yieldScale = {};
  for (const k of yieldKeys) {
    const baza = building.baza[k] ?? 0;
    const inc = building.przyrost[k] ?? 0;
    yieldAtDisplayLevel[k] = production.buildingEffectAtLevel(baza, inc, displayLevel);
    const scale = [];
    for (let l = 1; l <= maks; l++) scale.push(production.buildingEffectAtLevel(baza, inc, l));
    yieldScale[k] = scale;
  }
  // Happiness: the adapter's `formatHappinessDetailValue` / `formatHappinessScaleRow`.
  const gives = economyMod.buildingGivesHappiness(building);
  const zadowolenieAtDisplayLevel = gives ? economyMod.buildingHappinessAtLevel(building, displayLevel) : null;
  let zadowolenieScale = [];
  if (gives && maks > 1) {
    const values = [];
    for (let l = 1; l <= maks; l++) values.push(economyMod.buildingHappinessAtLevel(building, l));
    if (!values.every(v => v === values[0])) zadowolenieScale = values;
  }
  const mnoznikRole = bonusMod.mnoznikRoleForBuildingId(id) ?? null;
  const cumulativeMnoznik = bonusMod.cumulativeMnoznikForBuildingId(id, ALL_BUILDINGS);
  const structuralDefenseLine = upgradesMod.buildingStructuralDefenseBonusLine(id) ?? null;
  // Adapter: `itemCost('budynek', id, { buildings: ALL_BUILDINGS, units: [] }, 1)`, then
  // `buildingWorkCost(baseWork, civBonusy, pace, owner, difficulty)`; civBonusy = web `civBonusyForOwnerId(ownerId)`.
  const baseWork = production.itemCost('budynek', id, { buildings: ALL_BUILDINGS, units: [] }, 1);
  const civBonusy = civKey
    ? [...civBonusMod.civMatrixBonusyForCivKey(civKey), ...production.civProductionCostBonusyForCivKey(civKey)]
    : [];
  const workCost = production.buildingWorkCost(baseWork, civBonusy, buildCostPace, ownerId, difficulty);
  const stockCost = stockCostMod.buildingStockCost(building);
  const upkeepLevel = hasCity ? displayLevel : 1;
  const upkeepGold = upkeepMod.buildingUpkeep(building, upkeepLevel);
  const ratio = upkeepMod.readBuildingResourceUpkeepRatio(econParams, difficulty);
  const upkeepResources = upkeepMod.buildingResourceUpkeep(building, upkeepLevel, ratio);
  const labelKeys = [...Object.keys(stockCost)];
  for (const k of Object.keys(upkeepResources)) if (!labelKeys.includes(k)) labelKeys.push(k);
  const resourceLabels = {};
  for (const k of labelKeys) resourceLabels[k] = stockCostMod.stockResourceLabel(k);
  return {
    yieldAtDisplayLevel,
    yieldScale,
    zadowolenieAtDisplayLevel,
    zadowolenieScale,
    mnoznikRole,
    cumulativeMnoznik,
    structuralDefenseLine,
    workCost,
    stockCost,
    upkeepGold,
    upkeepResources,
    resourceLabels,
  };
}

const cases = [];
for (const id of BUILDING_IDS) {
  const maks = byId.get(id).maksPoziom;
  for (let level = 1; level <= Math.max(1, maks); level++) {
    // Full pace x difficulty grid for the owner-0 city; the other variants (owner 1, no city) use the defaults.
    const combos = [];
    for (const pace of PACES) for (const difficulty of DIFFICULTIES) combos.push([true, 0, pace, difficulty]);
    combos.push([true, 1, 'niski', 'normal'], [false, 0, 'niski', 'normal']);
    for (const [hasCity, ownerId, pace, difficulty] of combos) {
      cases.push({
        id,
        displayLevel: level,
        hasCity,
        buildCostPace: pace,
        difficulty,
        ownerId,
        civKey: null,
        expect: cardValues(id, level, hasCity, pace, difficulty, ownerId, null),
      });
    }
    // Civ variants (owner 0 with a city, owner 0 without a city): the card's civBonusy from the owner's civilization.
    const civCombos = [[true, 0, 'niski', 'normal'], [true, 0, 'wysoki', 'hard'], [false, 0, 'niski', 'normal']];
    for (const civKey of CIV_KEYS) {
      for (const [hasCity, ownerId, pace, difficulty] of civCombos) {
        cases.push({
          id,
          displayLevel: level,
          hasCity,
          buildCostPace: pace,
          difficulty,
          ownerId,
          civKey,
          expect: cardValues(id, level, hasCity, pace, difficulty, ownerId, civKey),
        });
      }
    }
  }
}

process.stdout.write(JSON.stringify({ pin: PIN, cases }, null, 1) + '\n');
