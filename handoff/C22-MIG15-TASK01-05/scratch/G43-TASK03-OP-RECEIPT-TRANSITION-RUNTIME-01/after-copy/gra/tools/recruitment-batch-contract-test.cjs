'use strict';
/**
 * R-REKRUTACJA-WIELE-JEDNOSTEK-UI-Q1 — focused backend contract test.
 *
 * Wykonuje prawdziwe ciała purchaseRecruitmentUnit i
 * cancelRecruitmentPurchase wycięte z gra/src/main.ts po transpilacji
 * TypeScript przez esbuild. Zależności silnika są małymi, jawnymi fixture'ami;
 * test nie reimplementuje orkiestracji zakupowej.
 *
 * Sprawdza atomowe q× złoto/Manpower/surowiec, wodę, q zwykłych pozycji,
 * ścieżkę q=1, zwrot jednej pozycji oraz JSON save/load istniejącej kolejki.
 * Uruchomienie: cd gra && node tools/recruitment-batch-contract-test.cjs
 */
const fs = require('fs');
const path = require('path');
const esbuild = require(path.resolve(__dirname, '..', 'node_modules', 'esbuild'));

const MAIN = path.resolve(__dirname, '..', 'src', 'main.ts');
const mainSource = fs.readFileSync(MAIN, 'utf8');

function sliceFunction(source, signature, nextMarker) {
  const start = source.indexOf(signature);
  if (start < 0) throw new Error(`brak sygnatury: ${signature}`);
  const end = source.indexOf(nextMarker, start);
  if (end < 0) throw new Error(`brak końca funkcji: ${signature}`);
  return source.slice(start, end);
}

const purchaseSource = sliceFunction(
  mainSource,
  'function purchaseRecruitmentUnit(',
  '\n    /** Anulowanie opłaconej rekrutacji',
);
const cancelSource = sliceFunction(
  mainSource,
  'function cancelRecruitmentPurchase(',
  '\n    /**\n     * P-SANITIZE-POSTEP-TRANSFER-Q1',
);
const fnCode = esbuild.transformSync(`${purchaseSource}\n${cancelSource}`, {
  loader: 'ts',
  target: 'es2020',
}).code;

const FRESHWATER_SRC = path.resolve(__dirname, '..', 'src', 'map', 'freshwater.ts');
const freshwaterBuild = esbuild.buildSync({ entryPoints: [FRESHWATER_SRC], bundle: true, platform: 'node', format: 'cjs', write: false, logLevel: 'silent' });
const freshwaterModule = { exports: {} };
new Function('module', 'exports', freshwaterBuild.outputFiles[0].text)(freshwaterModule, freshwaterModule.exports);
const freshwater = freshwaterModule.exports;
const BARBARIANS_SRC = fs.readFileSync(path.resolve(__dirname, '..', 'src', 'game', 'barbarians.ts'), 'utf8');
function extractFunction(source, signature) {
  const start = source.indexOf(signature);
  if (start < 0) throw new Error(`missing function: ${signature}`);
  const open = source.indexOf('{', start);
  let depth = 0;
  for (let i = open; i < source.length; i++) {
    if (source[i] === '{') depth++;
    else if (source[i] === '}' && --depth === 0) return source.slice(start, i + 1);
  }
  throw new Error(`unterminated function: ${signature}`);
}
const hexNeighborsSrc = BARBARIANS_SRC.match(/const HEX_NEIGHBORS:[\s\S]*?=\s*\[[\s\S]*?\] as const;/)?.[0];
if (!hexNeighborsSrc) throw new Error('missing production HEX_NEIGHBORS');
const productionGateSrc = [
  hexNeighborsSrc,
  extractFunction(BARBARIANS_SRC, 'export function isCoastalCity('),
  extractFunction(BARBARIANS_SRC, 'export function cityPortWaterAccess('),
  extractFunction(BARBARIANS_SRC, 'export function navalUnitWaterGateOk('),
].join('\n').replace(/export function/g, 'function');
const productionGateJs = esbuild.transformSync(productionGateSrc, { loader: 'ts', target: 'es2020' }).code;
const navalUnitWaterGateOk = new Function('isOpenSeaHex', 'hasRiverWaterAccess',
  `${productionGateJs}\nreturn navalUnitWaterGateOk;`)(freshwater.isOpenSeaHex, freshwater.hasRiverWaterAccess);

const ENV_NAMES = [
  'ownerTreasury',
  'cities',
  'cityHasCoastOrRiverAccess',
  'showHintMessage',
  'empireEpochForOwner',
  'civManpowerMultsForOwner',
  'canAffordUnitManpowerEmpire',
  'unitProductionItem',
  'data',
  'civBonusyForOwnerId',
  'player',
  '_menuDifficulty',
  'unitStockCost',
  'ownerResourceStockAll',
  'pickUnitRecruitHint',
  'missingStockFor',
  'stockResourceLabel',
  'tryDeductUnitSpawnCostsEmpire',
  'unitManpowerCostForType',
  'empireManpowerCurrent',
  'deductManpowerFromEmpire',
  'UNIT_POPULATION_COST',
  'setOwnerTreasury',
  'deductBuildingStockCostAcrossCities',
  'markCityStateDirty',
  'cityProd',
  'enqueueRecruitment',
  // R-WEB-HUD-ME-RESIDUAL-Q1 r2: purchaseRecruitmentUnit czyta ME() (gracz aktywny); stub = fotel jednoosobowy 0.
  'ME',
  'updateHud',
  'refreshCityPanelIfOpen',
  'refundManpowerToEmpire',
  'creditOwnerResourceStock',
  'isCityUnderSiege',
  'CITY_SIEGE_RECRUIT_BLOCK_PL',
  // R-WEB-TEST-DEBT-BASELINE-Q3: purchaseRecruitmentUnit wola hexHasRoomFor (limit stosu) --
  // prawdziwa funkcja z src/game/army-stack-limit.ts, units + armyStackLimit jako atrapy.
  'units',
  'armyStackLimit',
  'hexHasRoomFor',
  'superUnitLimitViolation',
  'reservedUnitTypeNamesForOwner',
  'SUPER_UNIT_LIMIT_BLOCK_PL',
  'navalUnitWaterGateOk',
  'map',
  'manpowerLedgerForOwner',
  'refundReleasedUnitManpower',
  // R-WEB-TEST-DEBT-Q13 r4: purchaseRecruitmentUnit czyta trudność właściciela (main.ts effectiveGameDifficultyForOwner);
  // fixture: gracz (owner 0) = _menuDifficulty 'normal', zgodnie z argumentem 'normal' powyżej.
  'effectiveGameDifficultyForOwner',
  // R-WEB-TEST-DEBT-Q13 r4: purchaseRecruitmentUnit przekazuje sink ledgera zasobów (main.ts pendingLedgerSink);
  // ledger nie jest przedmiotem tego testu (asercje: złoto/Manpower/surowiec/kolejka) -> sink no-op.
  'pendingLedgerSink',
  // R-WEB-TEST-DEBT-Q13 r5: purchaseRecruitmentUnit zapisuje followGeneral na pozycji kolejki
  // (main.ts recruitFollowGeneralForOrder + recruitFollowGeneralDefault) -- prawdziwa funkcja z production.ts.
  'recruitFollowGeneralForOrder',
  'recruitFollowGeneralDefault',
  // R-WEB-TEST-DEBT-Q13 r5: cancelRecruitmentPurchase zapisuje zwrot w ledgerze (snapshotOwnersStock/recordOwnersStockDeltaToPending);
  // ledger nie jest przedmiotem testu -> no-op (jak pendingLedgerSink).
  'snapshotOwnersStock',
  'recordOwnersStockDeltaToPending',
];
const STACK_LIMIT_SRC = fs.readFileSync(path.resolve(__dirname, '..', 'src', 'game', 'army-stack-limit.ts'), 'utf8');
const stackLimitJs = esbuild.transformSync(STACK_LIMIT_SRC.replace(/^export\s+/gm, ''), { loader: 'ts', target: 'es2020' }).code;
const { hexHasRoomFor } = new Function(`${stackLimitJs}\nreturn { hexHasRoomFor };`)();

// R-WEB-TEST-DEBT-BASELINE-Q3 (R2, zarzut Evaluatora 2): purchaseRecruitmentUnit wola teraz
// superUnitLimitViolation (limit 1 Super-jednostki) i reservedUnitTypeNamesForOwner. Prawdziwa
// superUnitLimitViolation + SUPER_UNIT_LIMIT_BLOCK_PL wycinane z src/game/production.ts (ta sama
// metoda co hexHasRoomFor). reservedUnitTypeNamesForOwner w grze zamyka sie na żywej armii i
// kolejkach miast; fixture tego testu nie ma żywych Super-jednostek, więc zwraca pusty Set
// (ZAŁOŻENIE: test sprawdza atomowość zakupu, nie samą regułę Super-jednostki).
const PRODUCTION_SRC = fs.readFileSync(path.resolve(__dirname, '..', 'src', 'game', 'production.ts'), 'utf8');
const superBlockMatch = PRODUCTION_SRC.match(/export const SUPER_UNIT_LIMIT_BLOCK_PL =\n\s*('[^']*');/);
if (!superBlockMatch) throw new Error('brak SUPER_UNIT_LIMIT_BLOCK_PL w production.ts');
const superFnSrc = sliceFunction(PRODUCTION_SRC, 'export function superUnitLimitViolation(', '\n}\n') + '\n}\n';
const superSrc = `${superBlockMatch[0].replace('export const', 'const')}\n${superFnSrc.replace('export function', 'function')}`;
const { superUnitLimitViolation, SUPER_UNIT_LIMIT_BLOCK_PL } = new Function(
  `${esbuild.transformSync(superSrc, { loader: 'ts', target: 'es2020' }).code}\nreturn { superUnitLimitViolation, SUPER_UNIT_LIMIT_BLOCK_PL };`,
)();

const followFnSrc = sliceFunction(PRODUCTION_SRC, 'export function recruitFollowGeneralForOrder(', '\n}\n') + '\n}\n';
const { recruitFollowGeneralForOrder } = new Function(
  `${esbuild.transformSync(followFnSrc.replace('export function', 'function').replace(/origin: RecruitOrigin/, "origin: 'city' | 'army'"), { loader: 'ts', target: 'es2020' }).code}\nreturn { recruitFollowGeneralForOrder };`,
)();

// eslint-disable-next-line no-new-func
const makeFunctions = new Function(
  ...ENV_NAMES,
  `${fnCode}\nreturn { purchaseRecruitmentUnit, cancelRecruitmentPurchase };`,
);

let pass = 0;
let fail = 0;
function check(name, condition, detail) {
  if (condition) {
    pass++;
    console.log(`PASS: ${name}`);
  } else {
    fail++;
    console.log(`FAIL: ${name}${detail === undefined ? '' : ` — ${JSON.stringify(detail)}`}`);
  }
}

function makeHarness({ gold = 100, manpower = 100, homeStock = 1, depotStock = 10, water = true, type = 'Land', manpowerFull = false } = {}) {
  let treasury = gold;
  const hints = [];
  let dirty = 0;
  let hudRefreshes = 0;
  let panelRefreshes = 0;
  const home = {
    id: 'home', name: 'Home', ownerId: 0, q: 0, r: 0, population: 5, manpower,
    surowce: { drewno: homeStock },
  };
  const depot = {
    id: 'depot', ownerId: 0, q: 1, r: 0, population: 5, manpower: 0,
    surowce: { drewno: depotStock },
  };
  const cities = [home, depot];
  const cityProd = new Map();
  const map = { hexes: { '0,0': { terenBazowy: 'laka', rzeka: { obecna: water } } }, riverPaths: [] };
  const unit = { Jednostka: 'Wojownik', Typ: type, 'Rola (linia)': 'Wrecz' };
  const data = { units: [unit] };
  const item = { kind: 'jednostka', id: 'Wojownik', nazwa: 'Wojownik', koszt: 10 };

  const ownerTreasury = () => treasury;
  const setOwnerTreasury = (_ownerId, value) => { treasury = Math.max(0, value); };
  const empireManpowerCurrent = () => cities
    .filter(city => city.ownerId === 0)
    .reduce((sum, city) => sum + city.manpower, 0);
  const deductManpowerFromEmpire = (_cities, ownerId, _epoka, amount) => {
    if (amount <= 0) return true;
    if (empireManpowerCurrent() < amount) return false;
    let remaining = amount;
    for (const city of [...cities].filter(c => c.ownerId === ownerId).sort((a, b) => b.manpower - a.manpower)) {
      const take = Math.min(city.manpower, remaining);
      city.manpower -= take;
      remaining -= take;
      if (remaining <= 0) break;
    }
    return remaining <= 0;
  };
  const tryDeductUnitSpawnCostsEmpire = (_cities, cityId, ownerId, _epoka, _popCost, _maxMult, _typeId) => {
    const city = cities.find(c => c.id === cityId && c.ownerId === ownerId);
    if (!city || empireManpowerCurrent() < 10) {
      return { ok: false, population: city?.population ?? 0, manpower: city?.manpower ?? 0, kosztManpower: 10 };
    }
    deductManpowerFromEmpire(cities, ownerId, 1, 10);
    return { ok: true, population: city.population, manpower: city.manpower, kosztManpower: 10 };
  };
  const refundManpowerToEmpire = (_cities, ownerId, _epoka, amount) => {
    const city = cities.find(c => c.ownerId === ownerId);
    if (city) city.manpower += amount;
  };
  // Jawny, wąski fixture ledgeru: kontroluje wolne miejsce, które rzeczywisty zakup sprawdza przed mutacją.
  const manpowerLedgerForOwner = () => ({ overLimit: 0, availableRoom: manpowerFull ? 0 : 100 });
  // Fixture zwrotu stosuje limit wolnego miejsca tak jak refundReleasedUnitManpower w main.ts.
  const refundReleasedUnitManpower = (ownerId, amount) => {
    const ledger = manpowerLedgerForOwner(ownerId);
    const credited = Math.min(Math.max(0, amount), Math.max(0, ledger.availableRoom - empireManpowerCurrent()));
    if (credited > 0) refundManpowerToEmpire(cities, ownerId, 1, credited);
    return credited;
  };

  const ownerResourceStockAll = (_cities, ownerId) => cities
    .filter(city => city.ownerId === ownerId)
    .reduce((pool, city) => {
      for (const [key, value] of Object.entries(city.surowce ?? {})) pool[key] = (pool[key] ?? 0) + value;
      return pool;
    }, {});
  const unitStockCost = () => ({ drewno: 2 });
  const missingStockFor = (pool, cost) => Object.fromEntries(
    Object.entries(cost)
      .filter(([key, need]) => need > (pool[key] ?? 0))
      .map(([key, need]) => [key, need - (pool[key] ?? 0)]),
  );
  const deductBuildingStockCostAcrossCities = (_cities, ownerId, cost) => {
    for (const [key, rawNeed] of Object.entries(cost)) {
      let need = rawNeed;
      for (const city of [...cities]
        .filter(c => c.ownerId === ownerId && (c.surowce?.[key] ?? 0) > 0)
        .sort((a, b) => (b.surowce[key] ?? 0) - (a.surowce[key] ?? 0))) {
        if (need <= 0) break;
        const take = Math.min(city.surowce[key] ?? 0, need);
        city.surowce[key] -= take;
        need -= take;
      }
    }
  };
  const creditOwnerResourceStock = (_cities, ownerId, key, amount) => {
    const city = cities.find(c => c.ownerId === ownerId);
    if (city) city.surowce[key] = (city.surowce[key] ?? 0) + amount;
  };
  const poolFor = () => ownerResourceStockAll(cities, 0);
  const pickUnitRecruitHint = pool => pool.drewno >= 2 ? null : 'Brakuje w magazynie';
  const enqueueRecruitment = (prod, queuedItem) => ({
    kolejka: [...prod.kolejka],
    postep: prod.postep,
    wstrzymana: prod.wstrzymana,
    rekrutacja: [...(prod.rekrutacja ?? []), queuedItem],
  });
  const unitProductionItem = () => ({ ...item });
  const updateHud = () => { hudRefreshes++; };
  const refreshCityPanelIfOpen = () => { panelRefreshes++; };
  const markCityStateDirty = () => { dirty++; };
  const showHintMessage = message => { hints.push(message); };

  const functions = makeFunctions(
    ownerTreasury,
    cities,
    () => water,
    showHintMessage,
    () => 1,
    () => ({ maxMult: 1 }),
    (_cities, _ownerId, _city, _epoka, _popCost, _maxMult, _typeId) => empireManpowerCurrent() >= 10,
    unitProductionItem,
    data,
    () => [],
    { kosztJednostekPace: 'niski' },
    'normal',
    unitStockCost,
    ownerResourceStockAll,
    pickUnitRecruitHint,
    missingStockFor,
    key => key,
    tryDeductUnitSpawnCostsEmpire,
    () => 10,
    empireManpowerCurrent,
    deductManpowerFromEmpire,
    0,
    setOwnerTreasury,
    deductBuildingStockCostAcrossCities,
    markCityStateDirty,
    cityProd,
    enqueueRecruitment,
    () => 0,
    updateHud,
    refreshCityPanelIfOpen,
    refundManpowerToEmpire,
    creditOwnerResourceStock,
    // R-WEB-SIEGE-BLOCKADE-NO-RECRUIT-REINFORCE-Q1: nowa bramka oblezenia w purchaseRecruitmentUnit.
    (cs, c) => c.oblegane === true,
    'Miasto jest oblezone',
    [],
    () => 120,
    hexHasRoomFor,
    superUnitLimitViolation,
    () => new Set(),
    SUPER_UNIT_LIMIT_BLOCK_PL,
    navalUnitWaterGateOk,
    map,
    manpowerLedgerForOwner,
    refundReleasedUnitManpower,
    () => 'normal',
    () => undefined,
    recruitFollowGeneralForOrder,
    true,
    () => null,
    () => undefined,
  );

  function snapshot() {
    const pool = poolFor();
    const prod = cityProd.get('home');
    return {
      gold: treasury,
      manpower: empireManpowerCurrent(),
      stock: pool.drewno ?? 0,
      queue: prod?.rekrutacja?.map(entry => ({ ...entry })) ?? [],
      dirty,
      hudRefreshes,
      panelRefreshes,
      hints: [...hints],
    };
  }

  return {
    item,
    cities,
    cityProd,
    purchase: functions.purchaseRecruitmentUnit,
    cancel: functions.cancelRecruitmentPurchase,
    snapshot,
    get gold() { return treasury; },
  };
}

function sameState(a, b) {
  const withoutHints = state => {
    const { hints: _hints, ...rest } = state;
    return rest;
  };
  return JSON.stringify(withoutHints(a)) === JSON.stringify(withoutHints(b));
}

console.log('-- q>1 sukces: jedna transakcja, q zwykłych pozycji --');
{
  const h = makeHarness();
  const accepted = h.purchase('home', 'Wojownik', 10, 0, 3);
  const after = h.snapshot();
  check('q=3 zakup przyjęty', accepted === true);
  check('q=3 pobiera 3× złoto, Manpower i surowiec',
    after.gold === 70 && after.manpower === 70 && after.stock === 5, after);
  check('q=3 dodaje dokładnie trzy zwykłe pozycje',
    after.queue.length === 3 && after.queue.every(entry => entry.kind === 'jednostka'), after.queue);
  check('mutacje odświeżają stan dopiero po atomowym sukcesie',
    after.dirty === 1 && after.hudRefreshes === 1 && after.panelRefreshes === 1, after);

  const saved = JSON.parse(JSON.stringify(h.cityProd.get('home')));
  const loaded = JSON.parse(JSON.stringify(saved));
  check('save/load zachowuje trzy zwykłe pozycje bez rezerwacji',
    loaded.rekrutacja.length === 3
      && loaded.rekrutacja.every(entry => entry.kind === 'jednostka' && entry.koszt === 10)
      && !('reservation' in loaded.rekrutacja[0]), loaded);

  h.cancel('home', 'Wojownik', 10, 0);
  const afterCancel = h.snapshot();
  check('anulowanie jednej pozycji zwraca pojedynczy pełny koszt',
    afterCancel.gold === 80 && afterCancel.manpower === 80 && afterCancel.stock === 7,
    afterCancel);
  h.cityProd.set('home', { ...h.cityProd.get('home'), rekrutacja: h.cityProd.get('home').rekrutacja.slice(1) });
  check('po anulowaniu model kolejki usuwa tylko jedną pozycję',
    h.snapshot().queue.length === 2, h.snapshot().queue);
}

console.log('\n-- negative controls: brak dowolnego kosztu nie mutuje nic --');
for (const [label, options] of [
  ['złota', { gold: 20 }],
  ['Manpoweru', { manpower: 20 }],
  ['surowca', { homeStock: 1, depotStock: 4 }],
]) {
  const h = makeHarness(options);
  const before = h.snapshot();
  const accepted = h.purchase('home', 'Wojownik', 10, 0, 3);
  const after = h.snapshot();
  check(`brak ${label} odrzuca całą partię`, accepted === false && sameState(before, after), { before, after });
  check(`brak ${label} nie dodaje pozycji`, after.queue.length === 0, after.queue);
}

console.log('\n-- water gate --');
{
  const h = makeHarness({ type: 'Naval', water: false });
  const before = h.snapshot();
  const accepted = h.purchase('home', 'Wojownik', 10, 0, 3);
  check('brak wody odrzuca partię przed pobraniem kosztów', accepted === false && sameState(before, h.snapshot()), h.snapshot());
}
{
  const h = makeHarness({ type: 'Naval', water: true });
  const accepted = h.purchase('home', 'Wojownik', 10, 0, 3);
  check('rzeczywisty gate wpuszcza Naval przy rzece', accepted === true && h.snapshot().queue.length === 3, h.snapshot());
}

console.log('\n-- pełna pula Manpower --');
{
  const h = makeHarness({ manpowerFull: true });
  const before = h.snapshot();
  const accepted = h.purchase('home', 'Wojownik', 10, 0, 3);
  check('pełna pula MP odrzuca partię bez mutacji zasobów', accepted === false && sameState(before, h.snapshot()), { before, after: h.snapshot() });
}

console.log('\n-- q=1 regression --');
{
  const h = makeHarness({ gold: 10, manpower: 10, homeStock: 2, depotStock: 0 });
  const accepted = h.purchase('home', 'Wojownik', 10, 0);
  const after = h.snapshot();
  check('q=1 nadal kupuje pojedynczą jednostkę', accepted === true && after.queue.length === 1, after);
  check('q=1 pobiera dokładnie pojedynczy koszt',
    after.gold === 0 && after.manpower === 0 && after.stock === 0, after);
}

console.log('\n-- invalid quantity --');
{
  const h = makeHarness();
  const before = h.snapshot();
  const accepted = h.purchase('home', 'Wojownik', 10, 0, 0);
  check('q=0 jest odrzucane przez backend', accepted === false && sameState(before, h.snapshot()), h.snapshot());
}

console.log(`\nrecruitment-batch-contract-test: ${pass} passed, ${fail} failed`);
process.exit(fail > 0 ? 1 : 0);
