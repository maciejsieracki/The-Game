'use strict';

const assert = require('node:assert/strict');
const { execFileSync } = require('node:child_process');
const { createHash } = require('node:crypto');
const posix = require('node:path').posix;
const ts = require(process.env.TYPESCRIPT_JS);

const pin = '07d2fbd72f758705f8e1d59cc4968027ffbafe75';
const repo = process.argv[2];
const mutant = process.argv[3] === '--mutant-discard-history';
const git = (args) => execFileSync('git', ['-C', repo, ...args], { encoding: 'utf8', maxBuffer: 1 << 26 });
const paths = new Set(git(['ls-tree', '-r', '--name-only', pin, '--', 'gra']).trim().split('\n'));
const raw = new Map();
const read = (path) => {
  if (!raw.has(path)) raw.set(path, git(['show', `${pin}:${path}`]));
  return raw.get(path);
};
const js = (input, fileName) => ts.transpileModule(input, {
  fileName, compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022, esModuleInterop: true },
}).outputText;
const modules = new Map();
function load(path) {
  if (modules.has(path)) return modules.get(path).exports;
  const module = { exports: {} };
  modules.set(path, module);
  const input = read(path);
  if (path.endsWith('.json')) {
    module.exports = JSON.parse(input);
  } else {
    const requirePinned = (specifier) => {
      assert.ok(specifier.startsWith('.'), `external ${specifier} in ${path}`);
      const base = posix.join(posix.dirname(path), specifier);
      const target = [base, `${base}.ts`, `${base}.tsx`, `${base}/index.ts`].find(p => paths.has(p));
      assert.ok(target, `unresolved ${specifier} in ${path}`);
      return load(target);
    };
    new Function('module', 'exports', 'require', js(input, path))(module, module.exports, requirePinned);
  }
  return module.exports;
}

const main = 'gra/src/main.ts';
const tree = ts.createSourceFile(main, read(main), ts.ScriptTarget.Latest, true);
function unique(filter, root = tree) {
  const hits = [];
  const visit = (node) => {
    if (filter(node)) hits.push(node);
    ts.forEachChild(node, visit);
  };
  visit(root);
  assert.equal(hits.length, 1, 'unique declaration in pinned main.ts');
  return hits[0];
}
const fn = (name) => unique(n => ts.isFunctionDeclaration(n) && n.name?.text === name);
const text = (node) => node.getText(tree);
const line = (node) => tree.getLineAndCharacterOfPosition(node.getStart(tree)).line + 1;

const snapshotProperty = unique(n => ts.isPropertyAssignment(n) && n.name.getText(tree) === 'tradeRoutes', fn('buildSaveGameSnapshot'));
assert.equal(text(snapshotProperty.initializer), 'tradeRoutes.slice()');
const loadStatement = unique(n => ts.isExpressionStatement(n) && /^tradeRoutes\s*=/.test(text(n)), fn('restoreGameFromSave'));
assert.equal(text(loadStatement), 'tradeRoutes = Array.isArray(saved.tradeRoutes) ? saved.tradeRoutes.slice() : [];');
const loadSlot = fn('loadGameFromSlot');
const loadBonus = unique(n => ts.isExpressionStatement(n) && /^tradeRouteBuildingBonusByCity\s*=/.test(text(n)), loadSlot);
const loadGrants = unique(n => ts.isExpressionStatement(n) && text(n) === 'recomputeTradeRouteResourceGrants();', loadSlot);
const recompute = fn('recomputeTradeRoutesNow');
const refreshCall = unique(n => ts.isCallExpression(n) && text(n.expression) === 'refreshTradeRoutes', recompute);
assert.equal(text(refreshCall.arguments[1]), 'tradeRoutes');
const notify = fn('reportTradeRouteEvents');
const grants = fn('recomputeTradeRouteResourceGrants');

const trade = load('gra/src/game/trade-routes.ts');
const save = load('gra/src/game/save.ts');
const events = load('gra/src/game/event-lifetime.ts');
const diplomacy = load('gra/src/game/diplomacy-treaties.ts');
const { RodzajTraktatu } = load('gra/src/types/diplomacy.ts');
const econParams = load('gra/data/econ-params.json');
const incomeParams = trade.loadTradeRouteIncomeParams(econParams, 'normal');
const dataDigest = createHash('sha256');
for (const [path, content] of [...raw.entries()].sort(([a], [b]) => a.localeCompare(b, 'en'))) {
  dataDigest.update(path).update('\0').update(content).update('\0');
}
console.log(JSON.stringify({ pin, node: process.version, typescript: ts.version, blobs: raw.size, sourceDigest: dataDigest.digest('hex'),
  lines: { snapshot: line(snapshotProperty), restore: line(loadStatement), loadBonus: line(loadBonus), loadGrants: line(loadGrants),
    recompute: line(recompute), refreshCall: line(refreshCall), notify: line(notify), grants: line(grants) }, mutant }));

const snapshot = new Function('tradeRoutes', `return { ${text(snapshotProperty)} };`);
const runMain = (inputs, discardHistory = false, reportEvents = true) => new Function(...Object.keys(inputs), js(`
  let tradeRoutes, tradeRouteBuildingBonusByCity, tradeRouteResourceGrants;
  ${text(loadStatement)}
  ${discardHistory ? 'tradeRoutes = [];' : ''}
  const restored = tradeRoutes;
  ${text(recompute)}
  ${text(notify)}
  ${text(grants)}
  ${text(loadBonus)}
  ${text(loadGrants)}
  const loadDerived = { bonus: Object.fromEntries(tradeRouteBuildingBonusByCity), grants: tradeRouteResourceGrants };
  recomputeTradeRoutesNow(${reportEvents});
  return { restored, loadDerived, routes: tradeRoutes, bonus: tradeRouteBuildingBonusByCity, grants: tradeRouteResourceGrants };
`, 'pinned-main-trade-slice.ts'))(...Object.values(inputs));

const city = (id, ownerId, q) => ({ id, ownerId, name: id, q, r: 0 });
const map = { szerokoscQ: 31, wysokoscR: 1, hexes: {}, seed: 1, riverPaths: [] };
for (let q = 0; q <= 30; q++) map.hexes[`${q},0`] = { terenBazowy: 'rownina' };
const originalCities = [city('p', 0, 12), city('z-old', 1, 9), city('a-new', 2, 15)];
const pair = (a, b) => [Math.min(a, b), Math.max(a, b)].join('_');
const deals = (partners) => partners.map(b => ({ id: `routes-${b}`, rodzaj: RodzajTraktatu.UmowaSzlakow, strony: [0, b], wygasaTura: null }));
assert.ok(diplomacy.hasSzlakowTreaty(deals([1, 2]), 0, 1));

const roundtrip = (cities, routeFields = {}) => save.deserializeGame(save.serializeGame({
  cities, seed: map.seed, tura: 5, units: [], ...routeFields,
}));

function play(saved, { partners = [1, 2], war = [], built = [], discard = false, report = true } = {}) {
  const tradeRouteEventLog = [];
  const tradeRouteEventPlayerCityIds = new Map();
  const toasts = [];
  const inputs = {
    ...trade, ...events, ...diplomacy,
    saved, cities: saved.cities, map, data: { econParams }, _menuDifficulty: 'normal',
    turn: saved.tura, cityBuilt: new Map(built), activeDeals: deals(partners), tradeRouteEventLog, tradeRouteEventPlayerCityIds,
    isBarbarian: owner => owner === -1,
    getDiploRelation: (a, b) => ({ status: war.includes(pair(a, b)) ? 'wojna' : 'neutralni' }),
    buildAllTerritoryNodes: () => saved.cities.map(c => ({ q: c.q, r: c.r, ownerId: c.ownerId, pop: 1 })),
    ownerHasTradeTech: () => true,
    tradeContactBetween: () => true,
    ownerHasNativeResourceAccess: (owner, key) => (owner === 1 && key === 'braz') || (owner === 2 && key === 'cegla'),
    ownerDiploLabel: owner => `owner ${owner}`,
    showHintMessage: message => toasts.push(message),
    refreshTradeRoutesOverlay: () => {}, refreshD1bHud: () => {},
    console: { error: (...args) => { throw new Error(args.join(' ')); } },
  };
  const result = runMain(inputs, discard, report);
  const income = trade.computeTradeRouteIncomeByCityBreakdown(result.routes, incomeParams).totalByCity;
  return { ...result, income, tradeRouteEventLog, tradeRouteEventPlayerCityIds, toasts };
}

const describe = (name, value) => console.log(JSON.stringify({ name,
  restored: value.restored.map(r => r.id), loadDerived: value.loadDerived, routes: value.routes,
  income: Object.fromEntries(value.income), bonuses: Object.fromEntries(value.bonus), grants: value.grants,
  events: value.tradeRouteEventLog, eventCities: Object.fromEntries(value.tradeRouteEventPlayerCityIds), toasts: value.toasts,
}));
const [p, old, fresh] = originalCities;
const oneRoute = play(roundtrip(originalCities), { partners: [1], report: false }).routes;
assert.deepEqual(oneRoute.map(r => r.toCityId), [old.id]);
const field = snapshot(oneRoute);
assert.notEqual(field.tradeRoutes, oneRoute);
const restored = roundtrip(originalCities, field);
assert.deepEqual(restored.tradeRoutes, oneRoute);

const alternative = play(roundtrip(originalCities), { partners: [2], report: false }).routes[0];
const candidateIncome = (route) => trade.tradeRouteIncomeForRoute(route, incomeParams);
const receivedKeys = (grants) => grants.filter(grant => grant.ownerId === p.ownerId).map(grant => grant.resourceKey);
assert.equal(candidateIncome(alternative), candidateIncome(oneRoute[0]));
assert.ok(alternative.id.localeCompare(oneRoute[0].id) < 0);
assert.equal(trade.tradeRouteExistenceLimitForCity(p.id, new Map()), 1);
console.log(JSON.stringify({ control: 'two independently valid equal routes', ids: [oneRoute[0].id, alternative.id],
  incomes: [candidateIncome(oneRoute[0]), candidateIncome(alternative)], playerSlots: 1 }));

const tie = play(restored, { discard: mutant });
describe(mutant ? 'mutation discards restored list' : 'tie with restored state', tie);
assert.deepEqual(tie.routes.map(r => r.toCityId), [old.id], 'D1 saved tie must preserve valid route');
assert.equal(tie.income.has(old.id), true);
assert.equal(tie.income.has(fresh.id), false);
assert.deepEqual(tie.tradeRouteEventLog, []);
assert.deepEqual(receivedKeys(tie.grants), ['braz']);

for (const [name, field] of [['legacy absent', {}], ['legacy invalid field', { tradeRoutes: { old: oneRoute } }]]) {
  const legacy = roundtrip(originalCities, field);
  assert.equal(legacy.tradeRoutes, undefined);
  const without = play(legacy);
  describe(name, without);
  assert.deepEqual(without.restored, []);
  assert.deepEqual(without.routes.map(r => r.toCityId), [fresh.id]);
  assert.equal(without.income.has(old.id), false);
  assert.equal(without.income.has(fresh.id), true);
  assert.deepEqual(without.tradeRouteEventLog, [], 'new route no longer emits an event');
  assert.deepEqual(receivedKeys(without.grants), ['cegla']);
}

const far = city(fresh.id, fresh.ownerId, 21);
const higher = play(roundtrip([p, old, far], field));
describe('saved route loses to higher current income', higher);
assert.deepEqual(higher.routes.map(r => r.toCityId), [far.id]);
assert.ok(candidateIncome(higher.routes[0]) > candidateIncome(oneRoute[0]));
assert.equal(higher.tradeRouteEventLog[0].id, `trade-lost-5-${oneRoute[0].id}`);
const invalid = play(restored, { war: ['0_1'] });
describe('saved route invalid in current war', invalid);
assert.deepEqual(invalid.routes.map(r => r.toCityId), [fresh.id]);
assert.match(invalid.tradeRouteEventLog[0].subtitle, /wojna/);
assert.equal(invalid.toasts.length, 1);
assert.deepEqual(receivedKeys(invalid.loadDerived.grants), ['braz']);
assert.deepEqual(receivedKeys(invalid.grants), ['cegla']);

const built = originalCities.map(c => [c.id, ['targowisko']]);
const withMarket = play(restored, { built });
const freshMarkets = play(roundtrip(originalCities), { built });
describe('market slots with history', withMarket);
describe('market slots without history', freshMarkets);
assert.deepEqual(withMarket.routes.map(r => [r.toCityId, r.budynekOdblokowany]), [[old.id, true], [fresh.id, false]]);
assert.deepEqual(freshMarkets.routes.map(r => [r.toCityId, r.budynekOdblokowany]), [[fresh.id, true], [old.id, false]]);
assert.ok(withMarket.bonus.has(old.id) && !withMarket.bonus.has(fresh.id));
assert.ok(freshMarkets.bonus.has(fresh.id) && !freshMarkets.bonus.has(old.id));

const altered = { ...oneRoute[0], id: 'stale-id', ownerId: 99, toOwnerId: 98, medium: 'morze',
  dystans: 999, status: 'brak_polaczenia', budynekOdblokowany: true };
const stale = play(roundtrip(originalCities, snapshot([altered])));
describe('derived external route fields rebuilt', stale);
assert.deepEqual(stale.restored, [altered]);
assert.deepEqual(stale.routes, oneRoute);
console.log('D1 PASS');

const internalCities = [city('p', 0, 12), city('m', 0, 15)];
const freshlyDerived = play(roundtrip(internalCities), { partners: [], report: false });
assert.equal(freshlyDerived.routes.length, 1, 'lądowa trasa wewnętrzna ważna');
const currentRoute = freshlyDerived.routes[0];
assert.equal(currentRoute.medium, 'lad');
const cachedA = { ...currentRoute, id: 'legacy-a', fromCityId: 'p', toCityId: 'm', dystans: 999 };
const cachedB = { ...currentRoute, id: 'legacy-b', fromCityId: 'm', toCityId: 'p', dystans: 888 };
const both = (order) => play(roundtrip(internalCities, snapshot(order)), { partners: [] });
const ab = both([cachedA, cachedB]);
const ba = both([cachedB, cachedA]);
assert.equal(ab.routes.length, 1);
assert.equal(ba.routes.length, 1);
assert.deepEqual(ab.routes.map(({id, fromCityId, toCityId, dystans}) => [id, fromCityId, toCityId, dystans]),
  [['legacy-a', 'p', 'm', currentRoute.dystans]]);
assert.deepEqual(ba.routes.map(({id, fromCityId, toCityId, dystans}) => [id, fromCityId, toCityId, dystans]),
  [['legacy-b', 'm', 'p', currentRoute.dystans]]);
assert.notEqual(currentRoute.id, cachedA.id);
assert.notEqual(currentRoute.id, cachedB.id);
assert.deepEqual(Object.fromEntries(ab.income), Object.fromEntries(ba.income));
assert.deepEqual(ab.tradeRouteEventLog.map(e => e.id), ['trade-lost-5-legacy-b']);
assert.deepEqual(ba.tradeRouteEventLog.map(e => e.id), ['trade-lost-5-legacy-a']);
console.log(JSON.stringify({ case: 'legacy internal unordered pair',
  noHistory: freshlyDerived.routes.map(r => [r.id, r.dystans]),
  savedAB: ab.routes.map(r => [r.id, r.fromCityId, r.toCityId, r.dystans]),
  savedBA: ba.routes.map(r => [r.id, r.fromCityId, r.toCityId, r.dystans]),
  sameIncomeByCity: Object.fromEntries(ab.income),
  lossesAB: ab.tradeRouteEventLog.map(e => e.id), lossesBA: ba.tradeRouteEventLog.map(e => e.id) }));
console.log('D1 EVAL EXTRA PASS');

const reverseExternal = { ...oneRoute[0], id: 'legacy-external-id', fromCityId: 'z-old', toCityId: 'p',
  ownerId: 1, toOwnerId: 0 };
const external = play(roundtrip(originalCities, snapshot([reverseExternal])));
assert.deepEqual(external.routes.map(({id, fromCityId, toCityId}) => [id, fromCityId, toCityId]),
  [['z-old->p:lad', 'z-old', 'p']]);
assert.deepEqual(receivedKeys(external.grants), ['braz']);
assert.deepEqual(external.tradeRouteEventLog.map(e => e.id), ['trade-lost-5-legacy-external-id']);
console.log(JSON.stringify({ case: 'legacy external direction', id: external.routes[0].id,
  grants: receivedKeys(external.grants), events: external.tradeRouteEventLog.map(e => e.id) }));
