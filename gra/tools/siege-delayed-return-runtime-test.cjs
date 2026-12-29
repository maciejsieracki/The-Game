'use strict';
const fs = require('fs');
const crypto = require('crypto');
const path = require('path');
const ts = require(path.join(__dirname, '..', 'node_modules', 'typescript'));
const root = path.resolve(__dirname, '..');
const mainPath = root + '/src/main.ts';
const armyPath = root + '/src/game/armyMerge.ts';
const mainText = fs.readFileSync(mainPath, 'utf8');
const armyText = fs.readFileSync(armyPath, 'utf8');
const mainSf = ts.createSourceFile(mainPath, mainText, ts.ScriptTarget.Latest, true, ts.ScriptKind.TS);
const armySf = ts.createSourceFile(armyPath, armyText, ts.ScriptTarget.Latest, true, ts.ScriptKind.TS);
function extract(sf, name) {
  let found;
  function walk(n) {
    if (ts.isFunctionDeclaration(n) && n.name?.text === name) found = n;
    ts.forEachChild(n, walk);
  }
  walk(sf);
  if (!found) throw Error('missing function ' + name);
  return found.getText(sf);
}
function emit(sf, name) { return ts.transpile(extract(sf, name).replace(/^export\s+/, ''), { target: ts.ScriptTarget.ES2020 }); }
const source = {
  prompt: extract(mainSf, 'promptMergeIfCoLocated'),
  flush: extract(mainSf, 'flushDeferredMergePrompts'),
  can: extract(armySf, 'canResolveSeparateReturn'),
  compute: extract(armySf, 'computeSeparateReturn'),
  resolve: extract(armySf, 'resolveSeparateReturnHex'),
};
const city = { id: 'siege-city', ownerId: 9, q: 0, r: 0, oblegane: false, defense: 70, hp: 500 };
const units = [
  { id: 'a', ownerId: 0, q: 5, r: 5, ruch: 5, ruchLeft: 2, hp: 81, stackGroupId: 'incoming' },
  { id: 'b', ownerId: 0, q: 5, r: 5, ruch: 4, ruchLeft: 1, hp: 63, stackGroupId: 'incoming' },
  { id: 'resident', ownerId: 0, q: 5, r: 5, ruch: 3, ruchLeft: 1, hp: 92, stackGroupId: 'resident' },
  { id: 'defender', ownerId: 9, q: 9, r: 9, ruch: 2, ruchLeft: 0, hp: 55, stackGroupId: 'defense' },
];
let isPreBattle = true;
let panel;
let queue = [];
let nextGroup = 0;
const effects = { render: 0, fog: 0, hints: [] };
const ctx = {
  units, cities: [city], deferredMergePrompts: queue,
  endTurnInProgress: false,
  isPreBattleOpen: () => isPreBattle, isDiplomacyAudienceOpen: () => false, flushDeferredNotices: () => {},
  isArmyMergePanelOpen: () => !!panel,
  isHuman: id => id === 0,
  coLocatedForMergePrompt: (xs, q, r, owner) => xs.filter(u => u.q === q && u.r === r && u.ownerId === owner),
  besiegingUnitsOnHex: () => [],
  mergeUnitRow: x => ({ ...x }),
  followLeaderAutoMergeDecision: () => 'prompt',
  armyStackLimit: () => 9, stackLimitBlockMessage: n => 'limit ' + n,
  showArmyMergePanel: x => { panel = x; },
  assignSharedStackGroupId: xs => { const id = 'joined-' + (++nextGroup); for (const x of xs) x.stackGroupId = id; },
  normalizeMergedFortify: () => {}, syncStackRuchLeft: () => {},
  showHintMessage: msg => effects.hints.push(msg), syncUnitsRender: () => effects.render++, refreshFog: () => effects.fog++,
  pickStackRepresentative: xs => xs[0], selectedId: 'a', selectPlayerUnit: () => {},
  unitRenderer: { setSelectionHex() {}, setHighlight() {}, clearHighlight() {} }, stackCanMove: () => false,
  reachableWithMergeTargets: () => new Set(), refreshD1bHud: () => {}, flushDeferredAutoPreBattle: () => {},
  unitAttackScore: () => 1, hasOwnCityAt: () => false,
  besiegedCityAtHex: (cs, q, r) => cs.find(c => c.q === q && c.r === r && c.oblegane) ?? null,
  canResolveSeparateReturn: (moving, q, r, blocked) => canResolveSeparateReturn(moving, q, r, blocked),
  resolveSeparateReturnHex: (xs, q, r, owner, pass) => resolveSeparateReturnHex(xs, q, r, owner, pass),
  computeSeparateReturn: (moving, cost) => computeSeparateReturn(moving, cost),
  isHexPassableForUnit: () => true,
  visibleStackOnHex: (xs, q, r, owner) => xs.filter(u => u.q === q && u.r === r && u.ownerId === owner),
};
for (const name of ['can', 'compute', 'resolve']) {
  const sourceName = name === 'can' ? 'canResolveSeparateReturn' : name === 'compute' ? 'computeSeparateReturn' : 'resolveSeparateReturnHex';
  const fn = new Function('ctx', 'with(ctx) { ' + emit(armySf, sourceName) + '; return ' + sourceName + '; }')(ctx);
  ctx[sourceName] = fn;
}
const prompt = new Function('ctx', 'with(ctx) { ' + emit(mainSf, 'promptMergeIfCoLocated') + '; return promptMergeIfCoLocated; }')(ctx);
ctx.promptMergeIfCoLocated = prompt;
const flush = new Function('ctx', 'with(ctx) { ' + emit(mainSf, 'flushDeferredMergePrompts') + '; return flushDeferredMergePrompts; }')(ctx);
ctx.flushDeferredMergePrompts = flush;
// Actual delayed path: open preBattle queues the real move context; closing preBattle flushes it into a real panel callback.
prompt(['a', 'b'], 0, 0, 3, 3);
const deferredQueued = queue.length === 1 && !panel;
isPreBattle = false;
flush();
const delayedPanelOpened = !!panel && queue.length === 0;
if (!deferredQueued || !delayedPanelOpened) throw Error('the production deferred prompt path did not replay');
const choice = panel.onSeparate;
const initial = structuredClone(units);
const groupBefore = units.slice(0, 2).map(x => x.stackGroupId);
// One member alone is now on an active siege hex. The stale whole-army return must be refused for both members.
city.q = 6; city.r = 6; city.oblegane = true;
const oneMemberSiege = units.find(x => x.id === 'b');
oneMemberSiege.q = 6; oneMemberSiege.r = 6; oneMemberSiege.oblegaCityId = city.id;
const blockedBefore = structuredClone(units);
choice();
const blockedMemberKeptWholeOrder = JSON.stringify(units) === JSON.stringify(blockedBefore);
const defenseUnchangedWhileBlocked = city.oblegane && city.defense === 70 && city.hp === 500 && units.find(x => x.id === 'defender').hp === 55;
// Lift the siege, retry the same actual confirmation callback. It should return both together and refund actual deducted movement.
city.oblegane = false;
oneMemberSiege.oblegaCityId = undefined; oneMemberSiege.q = 5; oneMemberSiege.r = 5;
choice();
const returnedAfterLift = units.slice(0, 2).every(u => u.q === 0 && u.r === 0 && u.hp === initial.find(x => x.id === u.id).hp && u.ruchLeft === u.ruch);
const oneFreshGroup = units[0].stackGroupId === units[1].stackGroupId && units[0].stackGroupId !== groupBefore[0] && units[1].stackGroupId !== groupBefore[1];
const afterLiftSnapshot = structuredClone(units);
const noLossesAndDefense = units.length === initial.length && units.find(x => x.id === 'defender').hp === 55 && city.defense === 70 && city.hp === 500;
// A new delayed confirmation is also blocked when the return target itself becomes besieged after the panel opens.
const units2 = [
  { id: 'c', ownerId: 0, q: 6, r: 6, ruch: 4, ruchLeft: 1, hp: 77, stackGroupId: 'incoming2' },
  { id: 'd', ownerId: 0, q: 6, r: 6, ruch: 4, ruchLeft: 2, hp: 66, stackGroupId: 'incoming2' },
  { id: 'resident2', ownerId: 0, q: 6, r: 6, ruch: 3, ruchLeft: 1, hp: 88, stackGroupId: 'resident2' },
];
ctx.units = units2; ctx.deferredMergePrompts = []; queue = ctx.deferredMergePrompts; ctx.deferredMergePrompts = queue; panel = undefined;
// `prompt` closes over the same context object and reads its live arrays.
prompt(['c', 'd'], 2, 2, 2, 2);
const p2 = panel.onSeparate;
const beforeTargetBlock = structuredClone(units2);
city.q = 2; city.r = 2; city.oblegane = true;
p2();
const targetBlockedNoMutation = JSON.stringify(units2) === JSON.stringify(beforeTargetBlock);
// At the real merge decision, a full destination stack blocks the panel/action before any mutation.
ctx.followLeaderAutoMergeDecision = () => 'limit-blocked';
panel = undefined;
const beforeLimitBlock = structuredClone(units2);
prompt(['c', 'd'], 2, 2, 2, 2);
const stackLimitBlockedNoPanel = panel === undefined && JSON.stringify(units2) === JSON.stringify(beforeLimitBlock);
const result = {
  sourceSha256: { mainTs: crypto.createHash('sha256').update(mainText).digest('hex'), armyMergeTs: crypto.createHash('sha256').update(armyText).digest('hex') },
  extracted: Object.fromEntries(Object.entries(source).map(([k,v]) => [k, { bytes: Buffer.byteLength(v), sha256: crypto.createHash('sha256').update(v).digest('hex') }])),
  deferredQueued, delayedPanelOpened, blockedMemberKeptWholeOrder, defenseUnchangedWhileBlocked,
  returnedAfterLift, oneFreshGroup, noLossesAndDefense, targetBlockedNoMutation, stackLimitBlockedNoPanel,
  finalUnits: units, afterLiftSnapshot, secondUnits: units2, hints: effects.hints,
  failures: [
    ...(!deferredQueued ? ['production deferred queue did not record move'] : []),
    ...(!delayedPanelOpened ? ['production flush did not open panel'] : []),
    ...(!blockedMemberKeptWholeOrder ? ['one member siege did not block whole return'] : []),
    ...(!defenseUnchangedWhileBlocked ? ['defense changed while blocked'] : []),
    ...(!returnedAfterLift ? ['whole return or actual movement refund failed after lift'] : []),
    ...(!oneFreshGroup ? ['returned army did not get fresh common group'] : []),
    ...(!noLossesAndDefense ? ['units/defense were lost or changed'] : []),
    ...(!targetBlockedNoMutation ? ['new siege on return target did not block'] : []),
    ...(!stackLimitBlockedNoPanel ? ['full-stack merge limit was not blocked'] : []),
  ],
};
console.log(JSON.stringify(result, null, 2));
if (result.failures.length) process.exitCode = 1;
