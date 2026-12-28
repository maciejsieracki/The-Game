'use strict';
const fs = require('node:fs');
const path = require('node:path');
const crypto = require('node:crypto');
const os = require('node:os');
const cp = require('node:child_process');
const GRA = path.resolve(__dirname, '..');
const ROOT = path.resolve(GRA, '..');
const TMP = fs.mkdtempSync(path.join(os.tmpdir(), 'c22-ai25-'));
const ENTRY = path.join(TMP, 'entry.ts');
const BUNDLE = path.join(TMP, 'bundle.cjs');
const OUT = process.env.C22_ECO25_OUT || TMP;
fs.mkdirSync(OUT, { recursive: true });
const esbuild = require(require.resolve('esbuild', { paths: [path.join(GRA, 'node_modules'), ROOT] }));
process.on('exit', () => { if (OUT === TMP) fs.rmSync(TMP, { recursive: true, force: true }); else fs.rmSync(TMP, { recursive: true, force: true }); });
const src = (rel) => JSON.stringify(path.join(GRA, 'src', rel));
fs.writeFileSync(ENTRY, `
import { generateMap, DEFAULT_WIDTH, DEFAULT_HEIGHT } from ${src('map/generator')};
import { computeStartPlacements } from ${src('units/setup')};
import { foundCity, cityName } from ${src('game/cities')};
import { loadGameData } from ${src('data/loader')};
import { advanceCityEconomy, sumEconomyForOwner } from ${src('game/turn-economy')};
import { ownerCanConvertWorkToTax, executeManualWorkTaxConversion } from ${src('game/work-tax')};
import { convertFoodReserveToTax, resolveFoodTaxRate } from ${src('game/empire-food')};
import { loadDifficultyParams } from ${src('game/ai')};
import { qualifiesForMajorAiDifficultyBonus, difficultyScienceBonusPerTurn } from ${src('game/ai-difficulty-bonus')};
export { generateMap, DEFAULT_WIDTH, DEFAULT_HEIGHT, computeStartPlacements, foundCity, cityName, loadGameData,
 advanceCityEconomy, sumEconomyForOwner, ownerCanConvertWorkToTax,
 executeManualWorkTaxConversion, convertFoodReserveToTax, resolveFoodTaxRate,
 loadDifficultyParams, qualifiesForMajorAiDifficultyBonus, difficultyScienceBonusPerTurn };
`, 'utf8');
esbuild.buildSync({ entryPoints: [ENTRY], bundle: true, platform: 'node', format: 'cjs', target: 'node18',
  loader: { '.ts': 'ts', '.json': 'json' }, outfile: BUNDLE, absWorkingDir: ROOT, logLevel: 'silent' });
const M = require(BUNDLE);
const capturedLog = [];
const print = console.log.bind(console);
console.log = (...args) => { const line = args.map(String).join(' '); capturedLog.push(line); print(...args); };
const main = fs.readFileSync(path.join(GRA, 'src/main.ts'), 'utf8');
let base = 'non-git-source';
try { base = cp.execFileSync('git', ['-C', ROOT, 'rev-parse', 'HEAD'], { encoding: 'utf8' }).trim(); } catch { /* portable archive without .git */ }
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
const routeCash = new Map([['p-cap', 9], ['p-town', 4], ['ai-cap', 7], ['ai-town', 3], ['ctrl-cap', 5], ['ctrl-town', 2]]);
const seaCash = new Map([['p-town', 2], ['ai-town', 1]]);
function cloneCities() { return cities.map(c => structuredClone(c)); }
function tick(built, manualTax = workManual) {
  const c = cloneCities();
  return { c, econ: M.advanceCityEconomy(c, map, data, 'normal', [], new Map(), built, 1,
    new Set(), ownerCiv, new Map(), undefined, undefined, 'wysoki', new Map(), routeCash,
    undefined, undefined, undefined, undefined, undefined, new Map(), undefined, new Map(),
    seaCash, manualTax, () => 'normal', undefined, { humanOwnerIds: [0] }) };
}
const live = tick(withMarket);
const baseTick = tick(withoutMarkets, new Map());
const noTaxTick = tick(withMarket, new Map());
const ownerIds = [0, 1, 2];
const byId = new Map(live.econ.perCity.map(x => [x.cityId, x]));
const baselineById = new Map(baseTick.econ.perCity.map(x => [x.cityId, x]));
const noTaxById = new Map(noTaxTick.econ.perCity.map(x => [x.cityId, x]));
const sums = Object.fromEntries(ownerIds.map(id => [id, M.sumEconomyForOwner(live.econ, id)]));
function near(a, b, label) { if (Math.abs(a-b) > 1e-8) throw new Error(`${label}: ${a} != ${b}`); }
function assert(ok, label) { if (!ok) throw new Error(label); }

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
  const bankState = new Map([[1, -100]]);
  const measured = [];
  bank(1, sums[1], bankState, live.econ, new Set(uncovered ? [1] : []), (_owner, value) => measured.push(value));
  negativeNns[uncovered ? 'uncoveredTrue' : 'uncoveredFalse'] = { start: -100, rawAfterUpkeep: measured[0], afterNnsFloor: bankState.get(1) };
}
assert(negativeNns.uncoveredFalse.afterNnsFloor < 0 && negativeNns.uncoveredTrue.afterNnsFloor === 0,
  'negative treasury NNS flag branches do not differ as expected');
const aiOpeningForZero = (live.econ.upkeepByOwner.get(1)?.utrzymanieRazem ?? 0) - sums[1].pieniadz;
const signedAiTreasury = {};
for (const [label, opening] of [['positive', 20], ['zero', aiOpeningForZero], ['negative', -100]]) {
  const state = new Map([[1, opening]]), measured = [];
  const result = bank(1, sums[1], state, live.econ, new Set(), (_owner, value) => measured.push(value));
  signedAiTreasury[label] = { opening, rawAfterUpkeep: measured[0], saved: result.after };
}
assert(signedAiTreasury.positive.rawAfterUpkeep > 0, 'positive opening treasury did not remain positive');
near(signedAiTreasury.zero.rawAfterUpkeep, 0, 'zero opening treasury result');
assert(signedAiTreasury.negative.rawAfterUpkeep < 0, 'negative opening treasury did not remain negative before handling');
// Every exported owner-income channel must be the one-pass sum of that owner's city rows.
const incomeComponents = ['pieniadz','nauka','doPuli','praca','kultura','pieniadzZTras'];
const componentLedger = Object.fromEntries(ownerIds.map(oid => {
  const rows = live.econ.perCity.filter(x => x.ownerId === oid);
  for (const component of incomeComponents) {
    near(sums[oid][component], rows.reduce((total, row) => total + row[component], 0),
      `owner ${oid} component ${component} sums once`);
  }
  const sumField = field => rows.reduce((total, row) => total + (row[field] ?? 0), 0);
  return [oid, { cityCount: rows.length, goldIncludingRoutes: sumField('pieniadz'), localGoldExRoutes: sumField('pieniadz') - sumField('pieniadzZTras'),
    routeGold: sumField('pieniadzZTras'), science: sumField('nauka'), work: sumField('praca'), workToPool: sumField('doPuli'),
    culture: sumField('kultura'), luxury: sumField('luksus'), netFood: sumField('zywnoscNetto') }];
}));

// The player path and AI path must bank the same measured fields using the same upkeep sign.
const playerGoldLine = exactStatement(/hState\.skarbiec \+= hEcon\.pieniadz;/, 'player gold banking');
const playerScienceLine = exactStatement(/hState\.nauka\s*\+=\s*hEcon\.nauka;/, 'player science banking');
const playerUpkeepCondition = exactStatement(/if \(hBalance && hBalance\.utrzymanieRazem > 0\) \{/, 'player upkeep condition');
const playerUpkeepLine = exactStatement(/hState\.skarbiec -= hBalance\.utrzymanieRazem;/, 'player upkeep deduction');
const playerBank = new Function('hState','hEcon','hBalance', `${playerGoldLine}; ${playerScienceLine}; ${playerUpkeepCondition} ${playerUpkeepLine} } return hState;`);
const playerBalance = live.econ.upkeepByOwner.get(0);
const playerBanked = playerBank({ skarbiec: 20, nauka: 0 }, sums[0], playerBalance);
near(playerBanked.skarbiec, 20 + sums[0].pieniadz - (playerBalance?.utrzymanieRazem ?? 0), 'player bank arithmetic');
near(playerBanked.nauka, sums[0].nauka, 'player science bank arithmetic');
for (const oid of [1,2]) {
  const expected = 20 + sums[oid].pieniadz - (live.econ.upkeepByOwner.get(oid)?.utrzymanieRazem ?? 0);
  near(banked[oid].afterNnsFloor, expected, `AI ${oid} gold bank uses owner income less owner upkeep once`);
  assert(banked[oid].routeCashIncludedOnce === sums[oid].pieniadzZTras, `AI ${oid} route cash ledger mismatch`);
}

// Same city inputs in isolated owner runs prove the city economy does not privilege owner id 0.
function isolatedOwnerTick(ownerId) {
  const source = structuredClone(cities.find(c => c.id === 'p-cap'));
  source.ownerId = ownerId;
  const built = new Map([[source.id, ['targowisko']]]);
  const isolated = M.advanceCityEconomy([source], map, data, 'normal', [], new Map(), built, 1,
    new Set(), new Map([[ownerId, 'romans']]), new Map(), undefined, undefined, 'wysoki', new Map(), new Map(),
    undefined, undefined, undefined, undefined, undefined, new Map(), undefined, new Map(),
    new Map(), new Map(), () => 'normal', undefined, { humanOwnerIds: [0] });
  return isolated.perCity[0];
}
const playerParityRow = isolatedOwnerTick(0), aiParityRow = isolatedOwnerTick(1);
const parityFields = ['pieniadz','pieniadzBrutto','pieniadzZTras','nauka','luksus','kultura','praca','doBudynkow','doPuli','zywnoscNetto'];
for (const field of parityFields) near(playerParityRow[field], aiParityRow[field], `same-city player/AI parity: ${field}`);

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

const result = {
  key: 'C22/25/OP/F1022-AI-INCOME', baseCommit: base,
  seed: 9191, synthetic: true,
  conversionRates: { workTaxPerWork: workRate, foodTaxPerFood: foodRate },
  cityInputs: cities.map(c => ({ id: c.id, ownerId: c.ownerId, q: c.q, r: c.r, population: c.population,
    market: (withMarket.get(c.id) ?? []).includes('targowisko'), workPercentToBuildings: c.podzialPracy.procentBudynki,
    tradeSplit: c.podzialHandlu })),
  marketDelta,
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
  ownerSums: sums, componentLedger, playerBanked: { start: 20, income: sums[0].pieniadz, science: sums[0].nauka, upkeep: playerBalance?.utrzymanieRazem ?? 0, after: playerBanked.skarbiec, scienceAfter: playerBanked.nauka }, sameCityPlayerAiParity: Object.fromEntries(parityFields.map(field => [field, playerParityRow[field]])), upkeepByOwner: Object.fromEntries(ownerIds.map(id => [id, live.econ.upkeepByOwner.get(id) ?? null])),
  bankedAI: banked,
  negativeNnsFlagCheck: negativeNns, signedAiTreasury,
  aiScienceBanking: { cityScience: sums[1].nauka, difficultyScienceBonus: aiScienceBonus,
    bankedScience: scienceBanked, sourceDifficultyLevel: 2, note: 'difficulty bonus reported separately from per-city science' },
  manualAIRefusal: { workEnabled: aiBuiltAllowed, workRemaining: aiPool.value, pendingWorkTax: aiPending.value,
    foodEnabled: foodAllowedAI, foodBefore, foodAfter: aiFood.foodRemaining, foodTax: aiFood.taxGained },
  manualPlayerConversion: { allowed: workGateForPlayer, workRate, work: playerWorkConversion,
    foodRate, food: playerFoodConversion, queuedToCapital: playerWorkConversion.taxGained + playerFoodConversion.taxGained },
  noPlayerTaxLeak: true,
  limitations: ['synthetic legal map and cities', 'exact source functions executed, not a game/full turn',
    'terrain yields and city locations come from generated map seed 9191',
    'owner civs, city population, trade cash inputs, routes, starting treasuries and NNS uncovered-owner flag are controlled inputs',
    'AI and player bank arithmetic use exact extracted source statements; upstream AI policy and full deficit balancing were not executed',
    'market comparison uses noTaxTick and baseTick with only Targowisko presence changed; player tax delta uses live and noTaxTick',
    'difficulty science bonus uses exact main.ts helper body with controlled major-AI eligibility, non-city-state and normal difficulty level 2'],
};
fs.writeFileSync(path.join(OUT, 'eco25-results.json'), JSON.stringify(result, null, 2) + '\n');
const rows = ['cityId,ownerId,market,grossLocalMoney,localMoneyAfterWealth,routeCash,totalGold,science,lux,work,foodNet'];
for (const x of result.perCity) rows.push([x.id,x.ownerId,(withMarket.get(x.id)||[]).includes('targowisko'),x.grossLocalMoney,x.localMoneyAfterWealth,x.routeCash,x.totalGold,x.science,x.lux,x.work,x.foodNet].join(','));
fs.writeFileSync(path.join(OUT, 'eco25-per-city.csv'), rows.join('\n') + '\n');
const sha = p => crypto.createHash('sha256').update(fs.readFileSync(p)).digest('hex');
const sourceFiles = ['src/main.ts','src/game/turn-economy.ts','src/game/economy.ts','src/game/work-tax.ts','src/game/ai.ts','src/game/ai-difficulty-bonus.ts',
  'src/game/empire-food.ts','src/game/cities.ts','data/econ-params.json','data/buildings.json'];
const manifestRows = sourceFiles.map(rel => {
  const abs = path.join(GRA, rel);
  return `${sha(abs)}  ${fs.statSync(abs).size}  ${rel}`;
});
console.log(`PASS: legal synthetic F1022 input; seed 9191; ${cities.length} cities`);
console.log(`PASS: source manual tax rates Work=${workRate}, Food=${foodRate}; AI refusal preserves reserves and tax`);
console.log(`PASS: advanceCityEconomy + sumEconomyForOwner; every owner component totals one-pass city rows; Targowisko and routes separated`);
console.log(`PASS: player one-shot tax remains in player capital; no leakage into AI/control`);
console.log(`PASS: exact main.ts AI/player bank arithmetic; same-city player/AI output parity; raw AI post-upkeep NNS result recorded`);
console.log(`PASS: AI science bank separates city science ${sums[1].nauka} from difficulty bonus ${aiScienceBonus}`);
console.log(`RESULT ${path.join(OUT, 'eco25-results.json')}`);
fs.writeFileSync(path.join(OUT, 'run.log'), capturedLog.join('\n') + '\n');
for (const rel of ['eco25-results.json','eco25-per-city.csv','run.log']) {
  const abs = path.join(OUT, rel);
  manifestRows.push(`${sha(abs)}  ${fs.statSync(abs).size}  ${rel}`);
}
fs.writeFileSync(path.join(OUT, 'manifest.sha256'), manifestRows.join('\n') + '\n');
