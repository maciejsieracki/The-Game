'use strict';
const fs = require('node:fs');
const path = require('node:path');
const crypto = require('node:crypto');
const cp = require('node:child_process');
const ROOT = path.resolve(__dirname, '../..');
const GRA = path.join(ROOT, 'gra');
const os = require('node:os');
const RUN = fs.mkdtempSync(path.join(os.tmpdir(), 'c22-market22-'));
const BUNDLE = path.join(RUN, 'trade-income-bundle.cjs');
const OUT = process.env.C22_ECO22_OUT ? path.resolve(process.env.C22_ECO22_OUT) : RUN;
if (OUT !== RUN) fs.mkdirSync(OUT, { recursive: true });
process.on('exit', () => fs.rmSync(RUN, { recursive: true, force: true }));
const esbuild = require('esbuild');
const ENTRY_SOURCE = `
import { generateMap, DEFAULT_WIDTH, DEFAULT_HEIGHT } from './gra/src/map/generator';
import { computeStartPlacements } from './gra/src/units/setup';
import { foundCity, cityName } from './gra/src/game/cities';
import { loadGameData } from './gra/src/data/loader';
import { advanceCityEconomy, sumEconomyForOwner, buildEconParams } from './gra/src/game/turn-economy';
import { ownerCanConvertWorkToTax, executeManualWorkTaxConversion } from './gra/src/game/work-tax';
import { convertFoodReserveToTax, resolveFoodTaxRate } from './gra/src/game/empire-food';
import { loadDifficultyParams } from './gra/src/game/ai';
import { qualifiesForMajorAiDifficultyBonus, difficultyScienceBonusPerTurn } from './gra/src/game/ai-difficulty-bonus';
import { refreshTradeRoutes, loadTradeRouteParams, loadTradeRouteIncomeParams, computeTradeRouteIncomeByCityBreakdown, computeTradeRouteBuildingBonusByCity, computeSeaTradeRouteCountByCity, computeSeaTradeBonusIncomeByCity } from './gra/src/game/trade-routes';
import { hydrateActiveDeals, hasSzlakowTreaty, treatiesBrokenByWar, removeTreatiesById } from './gra/src/game/diplomacy-treaties';
import { applyCivMatrixParam } from './gra/src/game/civ-matrix';
export { generateMap, DEFAULT_WIDTH, DEFAULT_HEIGHT, computeStartPlacements, foundCity, cityName, loadGameData,
 advanceCityEconomy, sumEconomyForOwner, buildEconParams, ownerCanConvertWorkToTax,
 executeManualWorkTaxConversion, convertFoodReserveToTax, resolveFoodTaxRate,
 loadDifficultyParams, qualifiesForMajorAiDifficultyBonus, difficultyScienceBonusPerTurn,
 refreshTradeRoutes, loadTradeRouteParams, loadTradeRouteIncomeParams, computeTradeRouteIncomeByCityBreakdown,
 computeTradeRouteBuildingBonusByCity, computeSeaTradeRouteCountByCity, computeSeaTradeBonusIncomeByCity,
 hydrateActiveDeals, hasSzlakowTreaty, treatiesBrokenByWar, removeTreatiesById,
 applyCivMatrixParam };
`;
esbuild.buildSync({ stdin: { contents: ENTRY_SOURCE, resolveDir: ROOT, sourcefile: 'c22-market22-entry.ts', loader: 'ts' },
  bundle: true, platform: 'node', format: 'cjs', target: 'node18',
  loader: { '.ts': 'ts', '.json': 'json' }, outfile: BUNDLE, absWorkingDir: ROOT, logLevel: 'silent' });
const M = require(BUNDLE);
const capturedLog = [];
const print = console.log.bind(console);
console.log = (...args) => { const line = args.map(String).join(' '); capturedLog.push(line); print(...args); };
const main = fs.readFileSync(path.join(GRA, 'src/main.ts'), 'utf8');
let base = 'UNKNOWN';
try { base = cp.execFileSync('git', ['-C', ROOT, 'rev-parse', 'HEAD'], { encoding: 'utf8' }).trim(); } catch {}
const data = M.loadGameData();
const econRates = data.econParams.budynki;
const workRate = econRates.targowisko_praca_na_podatek_kurs.normal;
const foodRate = M.resolveFoodTaxRate(econRates, 'normal');
const map = M.generateMap(M.DEFAULT_WIDTH, M.DEFAULT_HEIGHT, 9191);
const starts = M.computeStartPlacements(map, data);
const cities = [];
function addCity(id, ownerId, q, r, serial) {
  const c = M.foundCity({ id, ownerId, typeId: 'Osadnik', category: 'osadnik', q, r, ruch: 2, ruchLeft: 2 }, cities, map, M.cityName(serial));
  if (!c) return null;
  c.id = id;
  c.population = 7;
  c.magazynZywnosci = 80;
  cities.push(c);
  return c;
}
// Pick six valid, spaced sites deterministically from the generated legal map.
const capitalStarts = [starts.playerStart, ...starts.aiStarts.slice(0, 2)];
const caps = [
  addCity('p-cap', 0, capitalStarts[0].q, capitalStarts[0].r, 1),
  addCity('ai-cap', 1, capitalStarts[1].q, capitalStarts[1].r, 2),
  addCity('ctrl-cap', 2, capitalStarts[2].q, capitalStarts[2].r, 3),
];
if (caps.some(c => !c)) throw new Error('generator-provided capital placement rejected');
function addSecond(id, ownerId, cap, serial) {
  for (let d = 3; d <= 8; d++) for (let dq = -d; dq <= d; dq++) {
    for (const sign of [-1, 1]) {
      const q = cap.q + dq, r = cap.r + sign * (d - Math.abs(dq));
      if (q < 0 || r < 0 || q >= M.DEFAULT_WIDTH || r >= M.DEFAULT_HEIGHT) continue;
      const c = addCity(id, ownerId, q, r, serial);
      if (c) return c;
    }
  }
  throw new Error(`could not find legal second city for ${id}`);
}
addSecond('p-town', 0, caps[0], 4);
addSecond('ai-town', 1, caps[1], 5);
addSecond('ctrl-town', 2, caps[2], 6);
for (const c of cities) {
  // Keep the worker split identical in every run; city-specific yield input stays fixed.
  c.podzialPracyOverride = true;
  c.podzialPracy = { procentBudynki: 50, procentRozwoj: 50 };
  c.podzialHandluOverride = true;
  c.podzialHandlu = { procentNauka: 60, procentPieniadz: 30, procentLuksus: 10 };
}
const withMarket = new Map([
  ['p-cap', ['targowisko']], ['p-town', ['targowisko']],
  ['ai-cap', ['targowisko']], ['ai-town', ['targowisko']],
  ['ctrl-cap', []], ['ctrl-town', []],
]);
const withoutMarkets = new Map([...withMarket].map(([id]) => [id, []]));
const ownerCiv = new Map([[0, 'romans'], [1, 'grecy'], [2, 'egipcjanie']]);
const workGateForPlayer = M.ownerCanConvertWorkToTax(0, true, cities, withMarket);
const playerWorkPool = { value: 5 };
const playerPendingWorkTax = { value: 0 };
const playerWorkConversion = M.executeManualWorkTaxConversion(0, 5, workRate, workGateForPlayer, {
  getWorkPool: () => playerWorkPool.value,
  setWorkPool: (_id, value) => { playerWorkPool.value = value; },
  queueTax: (_id, value) => { playerPendingWorkTax.value += value; },
});
const playerFoodConversion = M.convertFoodReserveToTax(83.5, 50, foodRate, workGateForPlayer);
const workManual = new Map([['p-cap', playerWorkConversion.taxGained + playerFoodConversion.taxGained]]);
const tradeParams = M.loadTradeRouteParams(data.econParams, 'normal');
const tradeIncomeParams = M.loadTradeRouteIncomeParams(data.econParams, 'normal');
// R2 legacy `UmowaHandlowa` without an exchange payload hydrates to the route treaty.
let activeDeals = M.hydrateActiveDeals([{ id: 'peace-route-0-1', strony: [0, 1], rodzaj: 'umowa_handlowa' }]);
let atWar = false;
const routesPeace = M.refreshTradeRoutes(cities, [], map, withMarket,
  () => atWar, (a, b) => M.hasSzlakowTreaty(activeDeals, a, b), tradeParams,
  undefined, tradeIncomeParams, () => true, () => true);
assert(M.hasSzlakowTreaty(activeDeals, 0, 1), 'peace deal did not hydrate to active route treaty');
assert(routesPeace.some(r => r.status === 'polaczony' && r.ownerId === 0 && r.toOwnerId === 1),
  'production refreshTradeRoutes did not create owner 0↔1 route in peace');
const targowiskoBonus = M.buildEconParams(data, 'normal').budynekTargowiskoBonusHandlu;
const peaceBreakdown = M.computeTradeRouteIncomeByCityBreakdown(routesPeace, tradeIncomeParams,
  () => 0, cityId => (withMarket.get(cityId) ?? []).includes('targowisko') ? targowiskoBonus : 0);
const routesCountPeace = M.computeSeaTradeRouteCountByCity(routesPeace);
const seaPeace = M.computeSeaTradeBonusIncomeByCity(routesCountPeace, withMarket);
for (const [id, value] of seaPeace) {
  peaceBreakdown.totalByCity.set(id, (peaceBreakdown.totalByCity.get(id) ?? 0) + value);
  peaceBreakdown.maritimeByCity.set(id, (peaceBreakdown.maritimeByCity.get(id) ?? 0) + value);
}
const routeCashPeace = new Map(peaceBreakdown.totalByCity);
const routeBuildingBonusPeace = M.computeTradeRouteBuildingBonusByCity(routesPeace);
const activeTradeIdsBeforeWar = activeDeals.map(d => d.id);
const brokenTradeIds = M.treatiesBrokenByWar(activeDeals, 0, 1);
activeDeals = M.removeTreatiesById(activeDeals, brokenTradeIds);
atWar = true;
const routesWar = M.refreshTradeRoutes(cities, routesPeace, map, withMarket,
  () => atWar, (a, b) => M.hasSzlakowTreaty(activeDeals, a, b), tradeParams,
  undefined, tradeIncomeParams, () => true, () => true);
assert(!routesWar.some(r => r.status === 'polaczony' && r.ownerId === 0 && r.toOwnerId === 1),
  'route remained active after exact war treaty cleanup');
const warBreakdown = M.computeTradeRouteIncomeByCityBreakdown(routesWar, tradeIncomeParams,
  () => 0, cityId => (withMarket.get(cityId) ?? []).includes('targowisko') ? targowiskoBonus : 0);
const routesCountWar = M.computeSeaTradeRouteCountByCity(routesWar);
const seaWar = M.computeSeaTradeBonusIncomeByCity(routesCountWar, withMarket);
for (const [id, value] of seaWar) {
  warBreakdown.totalByCity.set(id, (warBreakdown.totalByCity.get(id) ?? 0) + value);
  warBreakdown.maritimeByCity.set(id, (warBreakdown.maritimeByCity.get(id) ?? 0) + value);
}
const routeCashWar = new Map(warBreakdown.totalByCity);
const routeBuildingBonusWar = M.computeTradeRouteBuildingBonusByCity(routesWar);
const routeCash = routeCashPeace;
const seaCash = peaceBreakdown.maritimeByCity;
function cloneCities() { return cities.map(c => structuredClone(c)); }
function tick(built, manualTax = workManual, buildingBonus = routeBuildingBonusPeace, routeIncome = routeCashPeace, seaIncome = peaceBreakdown.maritimeByCity) {
  const c = cloneCities();
  return { c, econ: M.advanceCityEconomy(c, map, data, 'normal', [], new Map(), built, 1,
    new Set(), ownerCiv, new Map(), undefined, undefined, 'wysoki', buildingBonus, routeIncome,
    undefined, undefined, undefined, undefined, undefined, new Map(), undefined, new Map(),
    seaIncome, manualTax, () => 'normal', undefined, { humanOwnerIds: [0] }) };
}
const live = tick(withMarket);
const baseTick = tick(withoutMarkets, new Map());
const noTaxTick = tick(withMarket, new Map());
const afterWarTick = (() => {
  const c = cloneCities();
  const econ = M.advanceCityEconomy(c, map, data, 'normal', [], new Map(), withMarket, 1,
    new Set(), ownerCiv, new Map(), undefined, undefined, 'wysoki', routeBuildingBonusWar, routeCashWar,
    undefined, undefined, undefined, undefined, undefined, new Map(), undefined, new Map(),
    warBreakdown.maritimeByCity, new Map(), () => 'normal', undefined, { humanOwnerIds: [0] });
  return { c, econ };
})();
const ownerIds = [0, 1, 2];
const byId = new Map(live.econ.perCity.map(x => [x.cityId, x]));
const baselineById = new Map(baseTick.econ.perCity.map(x => [x.cityId, x]));
const noTaxById = new Map(noTaxTick.econ.perCity.map(x => [x.cityId, x]));
const sums = Object.fromEntries(ownerIds.map(id => [id, M.sumEconomyForOwner(live.econ, id)]));
function near(a, b, label) { if (Math.abs(a-b) > 1e-8) throw new Error(`${label}: ${a} != ${b}`); }
function assert(ok, label) { if (!ok) throw new Error(label); }
assert(routesPeace.length > 0 && routeCashPeace.size > 0, 'peace route income is empty');
assert(activeTradeIdsBeforeWar.includes('peace-route-0-1') && brokenTradeIds.includes('peace-route-0-1'),
  'production treaty cleanup did not remove the peace route deal');
assert((routeCashWar.get('p-cap') ?? 0) <= (routeCashPeace.get('p-cap') ?? 0)
  && (routeCashWar.get('ai-cap') ?? 0) <= (routeCashPeace.get('ai-cap') ?? 0),
  'post-war income rose despite loss of the external treaty');
const routeCashExpected = (id, ownerId, allCash, maritimeCash) => {
  const total = allCash.get(id) ?? 0;
  const sea = Math.min(total, Math.max(0, maritimeCash.get(id) ?? 0));
  return total - sea + (ownerCiv.get(ownerId) ? M.applyCivMatrixParam(sea, ownerCiv.get(ownerId), 'eko_pieniadz_port_proc') : sea);
};
for (const id of ['p-cap', 'p-town', 'ai-cap', 'ai-town']) {
  const ownerId = cities.find(c => c.id === id).ownerId;
  near(live.econ.perCity.find(x => x.cityId === id)?.pieniadzZTras ?? 0,
    routeCashExpected(id, ownerId, routeCashPeace, peaceBreakdown.maritimeByCity),
    `${id} route cash fed exactly once into advanceCityEconomy`);
  near(afterWarTick.econ.perCity.find(x => x.cityId === id)?.pieniadzZTras ?? 0,
    routeCashExpected(id, ownerId, routeCashWar, warBreakdown.maritimeByCity),
    `${id} post-war route cash fed exactly once into advanceCityEconomy`);
}
const routeCashOwnerSums = Object.fromEntries([0, 1].map(oid => [oid,
  live.econ.perCity.filter(x => x.ownerId === oid).reduce((sum, x) => sum + x.pieniadzZTras, 0)]));
assert(routeCashOwnerSums[0] > 0 && routeCashOwnerSums[1] > 0, 'both owners did not receive route cash');

// The AI manual conversion gate must refuse and preserve both pool and pending tax.
const aiBuiltAllowed = M.ownerCanConvertWorkToTax(1, false, cities, withMarket);
const aiPool = { value: 17 };
const aiPending = { value: 0 };
const aiManual = M.executeManualWorkTaxConversion(1, 5, workRate, aiBuiltAllowed, {
  getWorkPool: () => aiPool.value,
  setWorkPool: (_id, value) => { aiPool.value = value; },
  queueTax: (_id, value) => { aiPending.value += value; },
});
assert(!aiBuiltAllowed && aiManual.workSpent === 0 && aiPool.value === 17 && aiPending.value === 0,
  'AI manual Work conversion changed its reserve or pending tax');
const foodBefore = 83.5;
const foodAllowedAI = M.ownerCanConvertWorkToTax(1, false, cities, withMarket);
const aiFood = M.convertFoodReserveToTax(foodBefore, 50, foodRate, foodAllowedAI);
assert(aiFood.foodSpent === 0 && aiFood.foodRemaining === foodBefore && aiFood.taxGained === 0,
  'AI manual Food conversion changed reserve/tax');

// Compare the exact same city inputs with/without markets: only local income is attributed to the building.
const marketDelta = {};
for (const id of ['p-cap', 'p-town', 'ai-cap', 'ai-town', 'ctrl-cap', 'ctrl-town']) {
  const a = noTaxById.get(id), b = baselineById.get(id);
  assert(a && b, `missing per-city result ${id}`);
  marketDelta[id] = {
    localMoneyNet: +(a.pieniadz - a.pieniadzZTras).toFixed(3),
    noMarketLocalMoneyNet: +(b.pieniadz - b.pieniadzZTras).toFixed(3),
    localDelta: +((a.pieniadz - a.pieniadzZTras) - (b.pieniadz - b.pieniadzZTras)).toFixed(3),
  };
  near(a.pieniadzZTras, b.pieniadzZTras, `${id} route cash is independent of market`);
}
// Player's one-shot tax is only in p-cap; AI and control get no portion of it.
assert(byId.get('p-cap').pieniadzBrutto > noTaxById.get('p-cap').pieniadzBrutto,
  'player one-shot tax not visible in local gross income');
assert(byId.get('ai-cap').pieniadzBrutto === noTaxById.get('ai-cap').pieniadzBrutto,
  'player tax leaked into AI capital');
assert(byId.get('ai-town').pieniadzBrutto === noTaxById.get('ai-town').pieniadzBrutto,
  'player tax leaked into AI second city');
assert(byId.get('ctrl-cap').pieniadzBrutto === noTaxById.get('ctrl-cap').pieniadzBrutto,
  'player tax leaked into control owner');

// Execute exactly the AI treasury arithmetic block from main.ts against these measured owner totals.
const exactStatement = (re, label) => { const m = main.match(re); if (!m) throw new Error(`missing ${label} in main.ts`); return m[0]; };
const pendingTax = new Map([[0, playerWorkConversion.taxGained + playerFoodConversion.taxGained]]);
const firstTaxTick = tick(withMarket, new Map([['p-cap', pendingTax.get(0)]]));
const pendingClearLine = exactStatement(/pendingManualWorkTaxByOwner\.clear\(\);/, 'one-shot pending tax clear');
new Function('pendingManualWorkTaxByOwner', pendingClearLine)(pendingTax);
assert(pendingTax.size === 0, 'pending tax did not clear after one tick');
const secondTaxTick = tick(withMarket, new Map());
assert(firstTaxTick.econ.perCity.find(x => x.cityId === 'p-cap').pieniadzBrutto
  > secondTaxTick.econ.perCity.find(x => x.cityId === 'p-cap').pieniadzBrutto,
  'one-shot tax did not affect only the first tick');
const bankSource = [
  exactStatement(/let aiSkarb = \(aiSkarbiecByOwner\.get\(oid\) \?\? 0\) \+ aiEcon\.pieniadz;/, 'AI income banking'),
  exactStatement(/const aiBalance = econ\.upkeepByOwner\.get\(oid\);/, 'AI upkeep lookup'),
  exactStatement(/if \(aiBalance && aiBalance\.utrzymanieRazem > 0\) \{\s*aiSkarb -= aiBalance\.utrzymanieRazem;\s*\}/, 'AI upkeep deduction'),
  exactStatement(/nnsRecordPostBank\(oid, aiSkarb\);/, 'pre-clamp bank measurement'),
  exactStatement(/if \(aiNnsUncoveredOwners\.has\(oid\) && aiSkarb < 0\) aiSkarb = 0;/, 'conditional NNS floor'),
  exactStatement(/aiSkarbiecByOwner\.set\(oid, aiSkarb\);/, 'AI treasury write'),
  'return { after: aiSkarbiecByOwner.get(oid) };',
].join('\n');
const bank = new Function('oid', 'aiEcon', 'aiSkarbiecByOwner', 'econ', 'aiNnsUncoveredOwners', 'nnsRecordPostBank',
  bankSource);
const startingTreasury = new Map([[1, 20], [2, 20]]);
const banked = {};
for (const oid of [1, 2]) {
  const actualEcon = sums[oid];
  const before = startingTreasury.get(oid);
  const rawRecords = [];
  const result = bank(oid, actualEcon, startingTreasury, live.econ,
    new Set(oid === 1 ? [] : [2]), (_owner, balance) => rawRecords.push(balance));
  banked[oid] = { start: before, incomeBeforeUpkeep: actualEcon.pieniadz,
    routeCashIncludedOnce: actualEcon.pieniadzZTras,
    localIncomeExRoute: actualEcon.pieniadz - actualEcon.pieniadzZTras,
    upkeep: live.econ.upkeepByOwner.get(oid)?.utrzymanieRazem ?? 0,
    rawAfterUpkeep: rawRecords[0], afterNnsFloor: result.after };
}
const negativeNns = {};
for (const uncovered of [false, true]) {
  const bankState = new Map([[1, -10000]]);
  const measured = [];
  bank(1, sums[1], bankState, live.econ, new Set(uncovered ? [1] : []), (_owner, value) => measured.push(value));
  negativeNns[uncovered ? 'uncoveredTrue' : 'uncoveredFalse'] = { start: -10000, rawAfterUpkeep: measured[0], afterNnsFloor: bankState.get(1) };
}
assert(negativeNns.uncoveredFalse.afterNnsFloor < 0 && negativeNns.uncoveredTrue.afterNnsFloor === 0,
  'negative treasury NNS flag branches do not differ as expected');

const scienceFnHead = 'function difficultyScienceBonusForOwner(ownerId: number): number {';
const scienceStart = main.indexOf(scienceFnHead);
if (scienceStart < 0) throw new Error('missing difficultyScienceBonusForOwner in main.ts');
function closeBrace(src, open) {
  let depth = 0, quote = null;
  for (let i = open; i < src.length; i++) {
    const ch = src[i];
    if (quote) { if (ch === '\\') i++; else if (ch === quote) quote = null; continue; }
    if (ch === '\'' || ch === '"' || ch === '`') { quote = ch; continue; }
    if (ch === '{') depth++;
    if (ch === '}' && --depth === 0) return i;
  }
  return -1;
}
const scienceOpen = main.indexOf('{', scienceStart);
const scienceEnd = closeBrace(main, scienceOpen);
const scienceSource = main.slice(scienceStart, scienceEnd + 1).replace(/^function difficultyScienceBonusForOwner\(ownerId: number\): number\s*/, '');
const scienceBonusForOwner = new Function('ownerId','qualifiesForMajorAiDifficultyBonus','isCityStateOwner',
  'loadDifficultyParams','data','aiDiffLevelForOwner','difficultyScienceBonusPerTurn', `return function(ownerId) ${scienceSource}`)(
  null, M.qualifiesForMajorAiDifficultyBonus, () => false, M.loadDifficultyParams, data, () => 2, M.difficultyScienceBonusPerTurn);
const aiScienceBonus = scienceBonusForOwner(1);
const aiScienceBank = new Map([[1, 0]]);
const scienceBankLine = exactStatement(/aiNaukaPoolByOwner\.set\(\s*oid,\s*\(aiNaukaPoolByOwner\.get\(oid\) \?\? 0\) \+ aiEcon\.nauka \+ difficultyScienceBonusForOwner\(oid\),\s*\);/, 'AI science bank expression');
const bankScience = new Function('oid','aiEcon','aiNaukaPoolByOwner','difficultyScienceBonusForOwner', `${scienceBankLine}; return aiNaukaPoolByOwner.get(oid);`);
const scienceBanked = bankScience(1, sums[1], aiScienceBank, scienceBonusForOwner);

// Replay the exact human treasury/science statements from main.ts against the same measured city totals.
const playerStatements = [
  exactStatement(/const hState = playerStateByHuman\.get\(hOid\)!;/, 'player state lookup'),
  exactStatement(/hState\.skarbiec \+= hEcon\.pieniadz;/, 'player treasury income addition'),
  exactStatement(/hState\.nauka\s*\+= hEcon\.nauka;/, 'player science addition'),
  exactStatement(/const hBalance = econ\.upkeepByOwner\.get\(hOid\);/, 'player upkeep lookup'),
  exactStatement(/if \(hBalance && hBalance\.utrzymanieRazem > 0\) \{/, 'player upkeep guard'),
  exactStatement(/hState\.skarbiec -= hBalance\.utrzymanieRazem;/, 'player upkeep subtraction'),
].join('\n') + '\n}';
const runPlayerBank = new Function('hOid', 'hEcon', 'econ', 'playerStateByHuman',
  `${playerStatements.replace('playerStateByHuman.get(hOid)!;', 'playerStateByHuman.get(hOid);')}\nreturn hState;`);
const playerStateByHuman = new Map([[0, { skarbiec: 20, nauka: 0 }]]);
const playerState = runPlayerBank(0, sums[0], live.econ, playerStateByHuman);
assert(playerState.skarbiec === 20 + sums[0].pieniadz - (live.econ.upkeepByOwner.get(0)?.utrzymanieRazem ?? 0),
  'player treasury must equal start + measured income - measured upkeep');
assert(playerState.nauka === sums[0].nauka, 'player science must equal measured city science');

const result = {
  key: 'C22/22/OP/F1022-ECO22-MARKET-TRADE-INCOME', candidateTreeSha256: base,
  seed: 9191, synthetic: true,
  conversionRates: { workTaxPerWork: workRate, foodTaxPerFood: foodRate },
  cityInputs: cities.map(c => ({ id: c.id, ownerId: c.ownerId, q: c.q, r: c.r, population: c.population,
    market: (withMarket.get(c.id) ?? []).includes('targowisko'), workPercentToBuildings: c.podzialPracy.procentBudynki,
    tradeSplit: c.podzialHandlu })),
  marketDelta,
  routeLifecycle: {
    normalizedLegacyDealKind: activeTradeIdsBeforeWar.includes('peace-route-0-1') ? 'UmowaSzlaków' : 'missing',
    peaceTreatyActiveBeforeBreak: true,
    brokenTreatyIds: brokenTradeIds,
    peaceRouteCount: routesPeace.length,
    postWarRouteCount: routesWar.length,
    peaceRoutes: routesPeace.map(r => ({ id: r.id, from: r.fromCityId, to: r.toCityId, ownerId: r.ownerId, toOwnerId: r.toOwnerId, status: r.status, medium: r.medium, income: r.dystans })),
    postWarRoutes: routesWar.map(r => ({ id: r.id, from: r.fromCityId, to: r.toCityId, ownerId: r.ownerId, toOwnerId: r.toOwnerId, status: r.status, medium: r.medium, income: r.dystans })),
    peaceIncomeByCity: Object.fromEntries(routeCashPeace), postWarIncomeByCity: Object.fromEntries(routeCashWar),
    marketBonusRate: targowiskoBonus,
    ownerRouteCash: routeCashOwnerSums,
  },
  postWarEconomyByCity: afterWarTick.econ.perCity.map(x => ({ id: x.cityId, ownerId: x.ownerId, routeCash: x.pieniadzZTras, totalGold: x.pieniadz })),
  oneShotTax: { firstTickCapitalGross: firstTaxTick.econ.perCity.find(x => x.cityId === 'p-cap').pieniadzBrutto,
    secondTickCapitalGross: secondTaxTick.econ.perCity.find(x => x.cityId === 'p-cap').pieniadzBrutto,
    queueClearedByExactMainStatement: pendingTax.size === 0 },
  playerTaxDeltaByCity: Object.fromEntries([...byId.keys()].map(id => [id, {
    localGrossMoneyDeltaFromTax: +(byId.get(id).pieniadzBrutto - noTaxById.get(id).pieniadzBrutto).toFixed(3),
    localMoneyAfterWealthDelta: +((byId.get(id).pieniadz - byId.get(id).pieniadzZTras)
      - (noTaxById.get(id).pieniadz - noTaxById.get(id).pieniadzZTras)).toFixed(3),
    scienceDelta: +(byId.get(id).nauka - noTaxById.get(id).nauka).toFixed(3),
    luxuryDelta: +(byId.get(id).luksus - noTaxById.get(id).luksus).toFixed(3),
  }])),
  perCity: live.econ.perCity.map(x => ({ id: x.cityId, ownerId: x.ownerId, grossLocalMoney: x.pieniadzBrutto,
    localMoneyAfterWealth: +(x.pieniadz - x.pieniadzZTras).toFixed(6), routeCash: x.pieniadzZTras,
    totalGold: x.pieniadz, science: x.nauka, lux: x.luksus, work: x.praca, foodNet: x.zywnoscNetto })),
  ownerSums: sums, upkeepByOwner: Object.fromEntries(ownerIds.map(id => [id, live.econ.upkeepByOwner.get(id) ?? null])),
  bankedAI: banked,
  bankedPlayer: { start: 20, income: sums[0].pieniadz,
    upkeep: live.econ.upkeepByOwner.get(0)?.utrzymanieRazem ?? 0,
    afterTreasury: playerState.skarbiec, science: playerState.nauka },
  negativeNnsFlagCheck: negativeNns,
  aiScienceBanking: { cityScience: sums[1].nauka, difficultyScienceBonus: aiScienceBonus,
    bankedScience: scienceBanked, sourceDifficultyLevel: 2, note: 'difficulty bonus reported separately from per-city science' },
  manualAIRefusal: { workEnabled: aiBuiltAllowed, workRemaining: aiPool.value, pendingWorkTax: aiPending.value,
    foodEnabled: foodAllowedAI, foodBefore, foodAfter: aiFood.foodRemaining, foodTax: aiFood.taxGained },
  manualPlayerConversion: { allowed: workGateForPlayer, workRate, work: playerWorkConversion,
    foodRate, food: playerFoodConversion, queuedToCapital: playerWorkConversion.taxGained + playerFoodConversion.taxGained },
  noPlayerTaxLeak: true,
  limitations: ['synthetic legal map and cities', 'exact R2 route/economy functions and selected exact main.ts statements executed, not a complete game/full turn',
    'terrain yields and city locations come from generated map seed 9191',
    'owner civs, city population, trade cash inputs, routes, starting treasuries and NNS uncovered-owner flag are controlled inputs',
    'AI bank block runs exact extracted source arithmetic; upstream AI policy and full deficit balancing were not executed',
    'market comparison uses noTaxTick and baseTick with only Targowisko presence changed; player tax delta uses live and noTaxTick',
    'difficulty science bonus uses exact main.ts helper body with controlled major-AI eligibility, non-city-state and normal difficulty level 2'],
};
fs.writeFileSync(path.join(OUT, 'trade-income-era-r2-r5.json'), JSON.stringify(result, null, 2) + '\n');
const rows = ['cityId,ownerId,market,grossLocalMoney,localMoneyAfterWealth,routeCash,totalGold,science,lux,work,foodNet'];
for (const x of result.perCity) rows.push([x.id,x.ownerId,(withMarket.get(x.id)||[]).includes('targowisko'),x.grossLocalMoney,x.localMoneyAfterWealth,x.routeCash,x.totalGold,x.science,x.lux,x.work,x.foodNet].join(','));
fs.writeFileSync(path.join(OUT, 'trade-income-era-r2-r5.csv'), rows.join('\n') + '\n');
const sha = p => crypto.createHash('sha256').update(fs.readFileSync(p)).digest('hex');
const sourceFiles = ['src/main.ts','src/game/turn-economy.ts','src/game/economy.ts','src/game/work-tax.ts','src/game/ai.ts','src/game/ai-difficulty-bonus.ts','src/game/trade-routes.ts','src/game/diplomacy-treaties.ts',
  'src/game/empire-food.ts','src/game/cities.ts','data/econ-params.json','data/buildings.json'];
const manifestRows = sourceFiles.map(rel => {
  const abs = path.join(GRA, rel);
  return `${sha(abs)}  ${fs.statSync(abs).size}  ${rel}`;
});
console.log(`PASS: legal synthetic ERA R2 input; seed 9191; ${cities.length} cities`);
console.log(`PASS: R2 treaty hydration -> production route refresh -> exact treaty cleanup -> route removal; routes=${routesPeace.length}->${routesWar.length}`);
console.log(`PASS: actual route breakdown + Targowisko + advanceCityEconomy; route cash owner0=${routeCashOwnerSums[0]} owner1=${routeCashOwnerSums[1]}`);
console.log(`PASS: R2 manual tax rates Work=${workRate}, Food=${foodRate}; AI refusal preserves reserves and tax`);
console.log(`PASS: advanceCityEconomy + sumEconomyForOwner; Targowisko comparison and separate route cash/tax/Trade streams`);
console.log(`PASS: player one-shot tax remains in player capital; no leakage into AI/control`);
console.log(`PASS: exact main.ts AI bank arithmetic; raw post-upkeep and conditional NNS result recorded`);
console.log(`PASS: AI science bank separates city science ${sums[1].nauka} from difficulty bonus ${aiScienceBonus}`);
console.log(`PASS: exact main.ts human bank statements; treasury ${playerState.skarbiec}, science ${playerState.nauka}`);
console.log(`DETAIL market local-money deltas (market minus no-market): ${JSON.stringify(marketDelta)}`);
console.log(`DETAIL owner income: player ${JSON.stringify(sums[0])}; AI ${JSON.stringify(sums[1])}`);
console.log(`DETAIL banked AI owner 1: ${JSON.stringify(banked[1])}`);
console.log(`DETAIL city components: ${JSON.stringify(live.econ.perCity.map(x => ({ id:x.cityId, ownerId:x.ownerId, gross:x.pieniadzBrutto, gold:x.pieniadz, routeCash:x.pieniadzZTras, science:x.nauka, luxury:x.luksus, work:x.praca, foodNet:x.zywnoscNetto })))}`);
console.log(`RESULT JSON and CSV: ${OUT}`);
