'use strict';
/**
 * Bounded Node-only reconciliation for the losing owner's surviving-city queue.
 * Executes real manpower and recruitment helpers plus the real post-battle capture helper.
 * It AST-extracts the current main.ts completion gate/result and unit builder; it does not claim
 * to run the whole browser end-turn or main.ts capture wrapper.
 */
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const ts = require(path.join(__dirname, '..', 'node_modules', 'typescript'));
const esbuild = require(path.join(__dirname, '..', 'node_modules', 'esbuild'));
const root = path.resolve(__dirname, '..');
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'mp-city-loss-chain-'));
const entry = path.join(tmp, 'entry.ts');
const bundle = path.join(tmp, 'bundle.cjs');
fs.writeFileSync(entry, `
export { applyCityCaptureAfterBattle } from ${JSON.stringify(path.join(root, 'src/game/post-battle-map'))};
export {
  cityManpowerMax, empireManpowerLedger, empireManpowerSpendable, clampEmpireManpowerAvailable,
  canAffordUnitManpowerEmpire, tryDeductUnitSpawnCostsEmpire,
  unitManpowerCostForType, tickManpowerUnitReplenishment,
} from ${JSON.stringify(path.join(root, 'src/game/manpower'))};
export { advanceRecruitmentGated } from ${JSON.stringify(path.join(root, 'src/game/production'))};
`);
esbuild.buildSync({ entryPoints: [entry], bundle: true, platform: 'node', format: 'cjs', target: 'node18', outfile: bundle, absWorkingDir: root, loader: { '.json': 'json' }, logLevel: 'silent' });
const M = require(bundle);
const source = fs.readFileSync(path.join(root, 'src/main.ts'), 'utf8');
const sf = ts.createSourceFile('main.ts', source, ts.ScriptTarget.Latest, true, ts.ScriptKind.TS);
let roomStatement = null, resultStatement = null;
function walk(n) {
  if (ts.isVariableDeclaration(n) && ts.isIdentifier(n.name)) {
    if (n.name.text === 'recMpLedger') roomStatement = n.parent.parent;
    if (n.name.text === 'recResult') resultStatement = n.parent.parent;
  }
  ts.forEachChild(n, walk);
}
walk(sf);
assert(roomStatement && resultStatement && resultStatement.getStart(sf) > roomStatement.getStart(sf), 'could not locate current completion-room gate/result in main.ts');
const completionGateSource = source.slice(roomStatement.getStart(sf), resultStatement.getStart(sf));
const recResultSource = source.slice(resultStatement.getStart(sf), resultStatement.getEnd());
let completionLoop = null, spawnPush = null;
function findLoop(n) {
  if (!completionLoop && ts.isForOfStatement(n) && n.expression.getText(sf) === 'recResult.completed') { completionLoop = n; return; }
  ts.forEachChild(n, findLoop);
}
function findPush(n) {
  if (!spawnPush && ts.isCallExpression(n) && ts.isPropertyAccessExpression(n.expression)
    && n.expression.expression.getText(sf) === 'units' && n.expression.name.text === 'push') { spawnPush = n; return; }
  ts.forEachChild(n, findPush);
}
findLoop(sf);
if (completionLoop) findPush(completionLoop);
assert(completionLoop && spawnPush && spawnPush.getStart(sf) > completionLoop.getStart(sf), 'could not locate current recResult.completed spawn loop');
const spawnSource = source.slice(completionLoop.getStart(sf), spawnPush.getEnd());
assert.match(completionGateSource, /recCompletionRoom\s*=\s*Math\.max\(0,\s*recMpLedger\.maximum\s*-\s*recMpLedger\.occupiedLiving\)/);
assert.match(completionGateSource, /queuedRecCost\s*>\s*recCompletionRoom/);
const recResultExecutable = ts.transpile(`${completionGateSource}\n${recResultSource}`, {
  target: ts.ScriptTarget.ES2020, module: ts.ModuleKind.None,
});
const recResultFromMain = new Function(
  'city', 'prodFinal', 'cities', 'manpowerLedgerForOwner', 'empireEpochForOwner',
  'unitManpowerCostForType', 'recMpMults', 'recMaxPerTurn',
  'isCityUnderSiege', 'recStackFree', 'advanceRecruitmentGated',
  `${recResultExecutable}\nreturn recResult;`,
);

let pass = 0;
const ok = (condition, name, actual) => {
  assert.ok(condition, `${name}: ${JSON.stringify(actual)}`);
  pass++;
  console.log(`PASS ${name}`);
};
const owner = 0, captor = 2, epoch = 1;
const cityA = { id: 'survivor', ownerId: owner, population: 10, manpower: 10_000, q: 0, r: 0, name: 'Survivor' };
const cityB = { id: 'lost', ownerId: owner, population: 10, manpower: 10_000, q: 4, r: 0, name: 'Lost' };
const cities = [cityA, cityB];
const units = [];
const cityProd = new Map([
  [cityA.id, { kolejka: [], postep: 37, rekrutacja: [{ kind: 'jednostka', id: 'Wojownik', nazwa: 'Wojownik', koszt: 50, manpowerCostPaid: 1_000, postep: 11 }] }],
  [cityB.id, { kolejka: [], postep: 19, rekrutacja: undefined }],
]);
const warriorCost = M.unitManpowerCostForType('Wojownik', epoch, 1, 1);
assert.equal(warriorCost, 1_000);
// Reconcile free MP exactly as real paid purchases/unit births do: nineteen 1k obligations
// leave 1k free MP against the old 20k cap (18 living + one surviving paid order).
for (let i = 0; i < 19; i++) {
  const d = M.tryDeductUnitSpawnCostsEmpire(cities, cityA.id, owner, epoch, 0, 1, 'Wojownik', 1);
  assert.equal(d.ok, true, `seed paid/live Manpower deduction ${i}`);
  if (i < 18) units.push({ id: `live-${i}`, ownerId: owner, typeId: 'Wojownik', hp: i === 0 ? 50 : 100, hpMax: 100, q: 10 + i, r: 10 });
}
function ledgerFor(ownerId) {
  const paidOrders = cities.filter(c => c.ownerId === ownerId).flatMap(c =>
    (cityProd.get(c.id)?.rekrutacja ?? []).map(item => ({ ownerId, typeId: item.id, manpowerCostPaid: item.manpowerCostPaid })));
  return M.empireManpowerLedger(cities, units, paidOrders, ownerId, epoch, 1, 1);
}
const pre = ledgerFor(owner);
ok(pre.maximum === 20_000 && pre.occupiedLiving === 18_000 && pre.reservedOrders === 1_000 && pre.overLimit === 0,
  'real ledger is under cap before losing city', pre);

// Snapshot queue/order progress before any capture; the survivor-city queue is the only one under test.
const prodBeforeCapture = cityProd.get(cityA.id);
const buildPostBeforeCapture = prodBeforeCapture.postep;
const paidOrderBeforeCapture = prodBeforeCapture.rekrutacja[0];
const paidOrderPostBeforeCapture = paidOrderBeforeCapture.postep;
const paidOrderCostBeforeCapture = paidOrderBeforeCapture.manpowerCostPaid;
ok(buildPostBeforeCapture === 37 && paidOrderPostBeforeCapture === 11 && paidOrderCostBeforeCapture === 1_000,
  'pre-capture primitive snapshots recorded', { buildPostBeforeCapture, paidOrderPostBeforeCapture, paidOrderCostBeforeCapture });

// Real game capture helper; attack anchor is a separate owner unit away from survivor army.
const attacker = { id: 'captor-anchor', ownerId: captor, typeId: 'Wojownik', hp: 100, q: cityB.q - 1, r: cityB.r };
units.push(attacker);
M.applyCityCaptureAfterBattle(cityB, [attacker], captor, units, attacker.id);
{ const l = ledgerFor(owner); M.clampEmpireManpowerAvailable(cities, owner, epoch, l.occupiedLiving + l.reservedOrders, 1); }
ok(cityB.ownerId === captor, 'real post-battle capture helper changes lost city owner', cityB.ownerId);
ok(units.filter(u => u.ownerId === owner && u.id.startsWith('live-')).length === 18,
  'living losing-owner army is preserved by capture', units.filter(u => u.ownerId === owner).map(u => u.id));
const post = ledgerFor(owner);
ok(post.maximum === 10_000 && post.occupiedLiving === 18_000 && post.reservedOrders === 1_000 && post.overLimit > 0,
  'real ledger recomputes surviving owner over cap after city loss', post);

const survivorOrder = paidOrderBeforeCapture;
const affordability = M.canAffordUnitManpowerEmpire(cities, owner, cityA, epoch, 0, 1, 'Wojownik', 1, post);
ok(!affordability, 'paid recruitment is blocked under the recalculated over-cap ledger', affordability);
const scoutAffordability = M.canAffordUnitManpowerEmpire(cities, owner, cityA, epoch, 0, 1, 'Zwiadowca', 1, post);
ok(scoutAffordability, 'zero-MP Scout remains allowed under the over-cap ledger', scoutAffordability);
const scoutDeduction = M.tryDeductUnitSpawnCostsEmpire(cities, cityA.id, owner, epoch, 0, 1, 'Zwiadowca', 1, post);
ok(scoutDeduction.ok && scoutDeduction.kosztManpower === 0, 'zero-MP Scout deduction succeeds without changing paid queue', scoutDeduction);

const wounded = units.find(u => u.id === 'live-0');
const replenish = M.tickManpowerUnitReplenishment(
  cities, [wounded], 'Normalny', () => epoch, () => undefined, () => 100,
  undefined, undefined, undefined, new Map([[owner, M.empireManpowerSpendable(post)]]),
);
ok(replenish.totalMpSpent === 0 && wounded.hp === 50,
  'renewal receives zero spendable MP while over cap', { replenish, hp: wounded.hp });

const runMainCompletion = (c, prod) => recResultFromMain(
  c, prod, cities, ledgerFor, () => epoch, M.unitManpowerCostForType,
  { maxMult: 1, costMult: 1 }, 1, () => false, 1, M.advanceRecruitmentGated,
);
const prodBefore = cityProd.get(cityA.id);
const held = runMainCompletion(cityA, prodBefore);
ok(held.completed.length === 0, 'current main.ts recResult returns no completion at zero room', held);
cityProd.set(cityA.id, held.prod);
ok(held.prod.postep === buildPostBeforeCapture
  && held.prod.rekrutacja[0] === paidOrderBeforeCapture
  && held.prod.rekrutacja[0].postep === paidOrderPostBeforeCapture
  && held.prod.rekrutacja[0].manpowerCostPaid === paidOrderCostBeforeCapture,
  'current main.ts recResult preserves both progress primitives, paid MP reservation, and order identity from pre-capture', held);

// Capture the lost city back through the same production helper. The survivor queue was never
// moved or cleared; restoring city capacity allows one queued completion through the exact main gate.
const reclaimAnchor = { id: 'reclaim-anchor', ownerId: owner, typeId: 'Zwiadowca', hp: 100, q: cityB.q - 1, r: cityB.r + 1 };
units.push(reclaimAnchor);
M.applyCityCaptureAfterBattle(cityB, [reclaimAnchor], owner, units, reclaimAnchor.id);
{ const l = ledgerFor(owner); M.clampEmpireManpowerAvailable(cities, owner, epoch, l.occupiedLiving + l.reservedOrders, 1); }
const restored = ledgerFor(owner);
ok(cityB.ownerId === owner && restored.maximum === 19_000 && restored.overLimit === 0,
  'real capture helper restores old owner capacity', restored);
const heldInput = cityProd.get(cityA.id);
const completed = runMainCompletion(cityA, heldInput);
ok(completed.completed.length === 1 && completed.completed[0] === survivorOrder && !completed.prod.rekrutacja,
  'current main.ts recResult completes exactly one held paid order after restoration', completed);
const spawnCountBefore = units.length;
const spawnFromMainLoop = new Function(
  'recResult', 'units', 'city', 'data', 'player', 'turn', 'cid', 'cityBuilt',
  'lookupUnitDef', 'applyRuchSwiataPace', 'normFieldVal', 'detIdSuffix',
  'bestBuildingProgressAfterCityVisit', 'unitStockCost', 'generalMaySpawnForOwner',
  'resolveRecruitFollowGeneral', 'recruitFollowGeneralDefault', 'categoryOf',
  `${spawnSource}\n}\nreturn units.at(-1);`,
);
const spawned = spawnFromMainLoop(
  completed, units, cityA, { buildings: [] }, { ruchSwiataPace: 'krotki' }, 12, cityA.id,
  new Map(), id => ({ Ruch: 2, Rola: 'Piechota', Typ: 'Wojskowa' }), x => x, x => x,
  () => 'x', () => ({ pancerzBonusProc: 0, parametryBonusProc: 0 }), () => ({}),
  () => false, () => false, false, () => 'piechota',
);
ok(spawned.ownerId === owner && spawned.typeId === survivorOrder.id
  && units.length === spawnCountBefore + 1 && units.filter(u => u.id === spawned.id).length === 1,
  'current main.ts completion-loop object builder creates exactly one unit for restored owner', spawned);

console.log(`mp-city-loss-chain-test: ${pass} passed, 0 failed`);
fs.rmSync(tmp, { recursive: true, force: true });
